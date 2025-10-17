from datetime import timezone
from django.shortcuts import get_object_or_404
from django.views import View
from rest_framework import generics, viewsets, filters
from rest_framework.views import APIView
from rest_framework.response import Response
from rest_framework import status
import pandas as pd # type: ignore
from django.core.files import File
from .models import Student, SchoolClass
from rest_framework.decorators import action, api_view, parser_classes, permission_classes
from django.utils.timezone import now
from .models import StudentAssignedExam, Student, SchoolClass, ExamSession, Question, Option, Subject
from .serializers import ExamSessionSerializer, ResultSerializer, QuestionSerializer, ActiveExamSerializer
from django.http import JsonResponse, HttpResponse
from rest_framework.parsers import MultiPartParser, FormParser
import csv
from rest_framework.permissions import AllowAny
from rest_framework_simplejwt.authentication import JWTAuthentication
from rest_framework.permissions import AllowAny
from django.utils import timezone


# -------------------------------
# Student Login (public)
# -------------------------------
class StudentLoginView(APIView):
    permission_classes = []  # Public

    def post(self, request):
        exam_number = request.data.get("exam_number")
        if not exam_number:
            return Response({"error": "Exam Number is required"}, status=status.HTTP_400_BAD_REQUEST)

        try:
            student = Student.objects.get(exam_number=exam_number)
        except Student.DoesNotExist:
            return Response({"error": "Invalid Exam Number"}, status=status.HTTP_400_BAD_REQUEST)

        # Get the currently active exam
        now = timezone.now()
        active_exam = ExamSession.objects.filter(start_time__lte=now, is_active=True).order_by("-start_time").first()

        if not active_exam:
            return Response({"error": "No active exam"}, status=status.HTTP_400_BAD_REQUEST)

        # Assign subjects for this student (without touching session/term)
        assigned_subjects = []
        for subject in active_exam.subjects.all():
            assignment, created = StudentAssignedExam.objects.get_or_create(
                student=student,
                exam_session=active_exam,
                subject=subject,
                defaults={
                    "started": False,
                    "connected": False,
                    "active": True,
                    "temp_answers": {},
                }
            )
            assigned_subjects.append({
                "subject": subject.name,
                "subject_id": subject.id,
                "started": assignment.started,
                "active": assignment.active,
            })

        return Response({
            "exam_number": student.exam_number,
            "full_name": f"{student.surname} {student.firstname} {student.othernames}".strip(),
            "class": getattr(student.school_class, "code", "N/A"),
            "exam": ExamSessionSerializer(active_exam).data,
            "assigned_subjects": assigned_subjects,
            "active_exam": True
        })
    
# -------------------------------
# Admin ViewSets (JWT protected)on
# -------------------------------
from .models import (
    AcademicSession, Term, SchoolClass, Subject,
    Student, StudentAssignedExam, SchoolInfo,
    ExamSession, Question
)
from .serializers import (
    AcademicSessionSerializer, TermSerializer, SchoolClassSerializer,
    SubjectSerializer, StudentSerializer, StudentAssignedExamSerializer,
    SchoolInfoSerializer, ExamSessionSerializer, QuestionSerializer, 
)

class AcademicSessionViewSet(viewsets.ModelViewSet):
    queryset = AcademicSession.objects.all()
    serializer_class = AcademicSessionSerializer
    authentication_classes = [JWTAuthentication]
    permission_classes = [AllowAny]


class TermViewSet(viewsets.ModelViewSet):
    queryset = Term.objects.all()
    serializer_class = TermSerializer
    authentication_classes = [JWTAuthentication]
    permission_classes = [AllowAny]


class SchoolClassViewSet(viewsets.ModelViewSet):
    queryset = SchoolClass.objects.all()
    serializer_class = SchoolClassSerializer
    authentication_classes = [JWTAuthentication]
    permission_classes = [AllowAny]

    @action(detail=True, methods=["get"])
    def subjects(self, request, pk=None):
        school_class = self.get_object()
        subjects = school_class.subjects.all()
        serializer = SubjectSerializer(subjects, many=True)
        return Response(serializer.data)

    @action(detail=True, methods=["get"])
    def Students(self, request, pk=None):
        school_class = self.get_object()
        Students = school_class.Students.all()
        serializer = StudentSerializer(Students, many=True)
        return Response(serializer.data)


class SubjectViewSet(viewsets.ModelViewSet):
    queryset = Subject.objects.all()
    serializer_class = SubjectSerializer
    authentication_classes = [JWTAuthentication]
    permission_classes = [AllowAny]


class StudentViewSet(viewsets.ModelViewSet):
    queryset = Student.objects.all().order_by("-created_at")
    serializer_class = StudentSerializer
    authentication_classes = [JWTAuthentication]
    permission_classes = [AllowAny]


class StudentAssignedExamViewSet(viewsets.ModelViewSet):
    queryset = StudentAssignedExam.objects.all()
    serializer_class = StudentAssignedExamSerializer
    authentication_classes = [JWTAuthentication]
    permission_classes = [AllowAny]

    def perform_create(self, serializer):
        """
        Populate academic_session and term from student's schoolinfo if not provided
        """
        student = serializer.validated_data.get("student")
        academic_session = getattr(student.schoolinfo, "academic_session", None)
        term = getattr(student.schoolinfo, "term", None)
        serializer.save(academic_session=academic_session, term=term)

    @action(detail=True, methods=["post"])
    def release_ip(self, request, pk=None):
        exam = self.get_object()
        exam.ip_address = None
        exam.save()
        return Response({"status": "ip released", "exam_id": exam.id})

    @action(detail=True, methods=["post"])
    def allow_relogin(self, request, pk=None):
        exam = self.get_object()
        exam.can_relogin = True
        exam.save()
        return Response({"status": "relogin allowed", "exam_id": exam.id})

class SchoolInfoViewSet(viewsets.ModelViewSet):
    queryset = SchoolInfo.objects.all()
    serializer_class = SchoolInfoSerializer
    authentication_classes = [JWTAuthentication]
    permission_classes = [AllowAny]


# views.py
class ExamSessionViewSet(viewsets.ModelViewSet):
    queryset = ExamSession.objects.all().order_by("-created_at")
    serializer_class = ExamSessionSerializer
    authentication_classes = [JWTAuthentication]
    permission_classes = [AllowAny]

    @action(detail=True, methods=["post"])
    def start(self, request, pk=None):
        try:
            exam = self.get_object()
            exam.start_time = timezone.now()
            exam.is_active = True
            exam.save()
            return Response({"message": "Exam started", "id": exam.id}, status=status.HTTP_200_OK)
        except Exception as e:
            return Response({"error": str(e)}, status=status.HTTP_400_BAD_REQUEST)

    @action(detail=True, methods=["post"])
    def end(self, request, pk=None):
        exam = self.get_object()
        exam.is_active = False
        exam.save()
        return Response({"status": "exam ended"}, status=status.HTTP_200_OK)

def create(self, request, *args, **kwargs):
    mappings = request.data.pop("mappings", [])
    serializer = self.get_serializer(data=request.data)
    serializer.is_valid(raise_exception=True)
    exam_session = serializer.save()

    # ✅ Apply mappings: assign subjects per class
    for mapping in mappings:
        class_id = mapping.get("class_id")
        subject_ids = mapping.get("subject_ids", [])
        if class_id:
            exam_session.classes.add(class_id)

            # 🔹 Auto-assign all students in this class
            from .models import Student
            from exams.models import StudentAssignedExam
            students = Student.objects.filter(school_class_id=class_id)
            for student in students:
                StudentAssignedExam.objects.get_or_create(
                    student=student,
                    exam_session=exam_session
                )

        if subject_ids:
            for sid in subject_ids:
                exam_session.subjects.add(sid)

    return Response(serializer.data, status=status.HTTP_201_CREATED)


class QuestionViewSet(viewsets.ModelViewSet):
    queryset = Question.objects.all().prefetch_related("options")
    serializer_class = QuestionSerializer
    authentication_classes = [JWTAuthentication]
    permission_classes = [AllowAny]
    filter_backends = [filters.SearchFilter, filters.OrderingFilter]
    search_fields = ['text', 'subject__name', 'subject__classes__code']

    def get_queryset(self):
        queryset = Question.objects.all().prefetch_related("options")
        subject = self.request.query_params.get("subject")
        if subject:
            queryset = queryset.filter(subject_id=subject)
        return queryset

    @action(detail=False, methods=["post"])
    def upload(self, request):
        file = request.FILES.get("file")
        subject_id = request.data.get("subject")

        if not file or not subject_id:
            return Response({"error": "File and subject are required"}, status=400)

        try:
            if file.name.endswith(".csv"):
                df = pd.read_csv(file)
            else:
                df = pd.read_excel(file)

            created = []
            for _, row in df.iterrows():
                q = Question.objects.create(
                    subject_id=subject_id,
                    text=row["text"],
                    options=row["options"].split("|"),  # pipe-separated
                    correct_answer=row["correct_answer"]
                )
                created.append(q.id)

            return Response({"created": created}, status=201)

        except Exception as e:
            return Response({"error": str(e)}, status=400)


# -------------------------------
# Bulk Student upload
# -------------------------------
class BulkStudentUploadView(APIView):
    def post(self, request, format=None):
        file = request.FILES.get("file")
        if not file:
            return Response({"error": "No file uploaded"}, status=400)

        try:
            if file.name.endswith(".csv"):
                df = pd.read_csv(file)
            else:
                df = pd.read_excel(file)

            created = []
            for _, row in df.iterrows():
                try:
                    school_class = SchoolClass.objects.get(code=row["school_class"])
                    Student = Student.objects.create(
                        surname=row["surname"],
                        firstname=row["firstname"],
                        othernames=row.get("othernames", ""),
                        gender=row["gender"],
                        school_class=school_class,
                        passport=row.get("passport", ""),
                    )
                    created.append(Student.exam_number)
                except Exception as e:
                    print("Error:", e)

            return Response({"created": created}, status=201)

        except Exception as e:
            return Response({"error": str(e)}, status=400)


# -------------------------------
# Reports
# -------------------------------
class ReportsViewSet(viewsets.ViewSet):
    authentication_classes = [JWTAuthentication]
    permission_classes = [AllowAny]

    @action(detail=False, methods=["get"], url_path="class/(?P<class_id>[^/.]+)")
    def class_report(self, request, class_id=None):
        school_class = SchoolClass.objects.get(pk=class_id)
        Students = Student.objects.filter(school_class=school_class)
        data = []

        for cand in Students:
            exams = StudentAssignedExam.objects.filter(Student=cand)
            row = {
                "exam_number": cand.exam_number,
                "name": f"{cand.surname} {cand.firstname}",
                "subjects": []
            }
            for e in exams:
                row["subjects"].append({
                    "subject": e.subject.name,
                    "ca1": e.ca1_score or 0,
                    "ca2": e.ca2_score or 0,
                    "exam": e.exam_score or 0,
                    "total": e.total(),
                })
            data.append(row)

        return Response({
            "class": school_class.code,
            "Students": data
        })

    @action(detail=False, methods=["get"], url_path="Student/(?P<Student_id>[^/.]+)")
    def Student_report(self, request, Student_id=None):
        cand = Student.objects.get(pk=Student_id)
        exams = StudentAssignedExam.objects.filter(Student=cand)
        data = []
        total_score = 0

        for e in exams:
            score = e.total()
            total_score += score
            data.append({
                "subject": e.subject.name,
                "ca1": e.ca1_score or 0,
                "ca2": e.ca2_score or 0,
                "exam": e.exam_score or 0,
                "total": score
            })

        return Response({
            "Student": {
                "name": f"{cand.surname} {cand.firstname} {cand.othernames}",
                "exam_number": cand.exam_number,
                "class": cand.school_class.code,
            },
            "subjects": data,
            "cumulative_total": total_score
        })


# -------------------------------
# Utility APIs
# -------------------------------
@api_view(["GET"])
def class_results(request, class_id):
    try:
        school_class = SchoolClass.objects.get(id=class_id)
    except SchoolClass.DoesNotExist:
        return Response({"error": "Class not found"}, status=404)

    results = StudentAssignedExam.objects.filter(Student__school_class=school_class)
    serializer = ResultSerializer(results, many=True)
    return Response(serializer.data)


@api_view(["POST"])
@parser_classes([MultiPartParser, FormParser])
def bulk_upload_questions(request):
    try:
        file = request.FILES["file"]
        if file.name.endswith(".csv"):
            df = pd.read_csv(file)
        else:
            df = pd.read_excel(file)

        required_cols = ["class", "subject", "text", "option_a", "option_b", "option_c", "option_d", "correct_option"]
        for col in required_cols:
            if col not in df.columns:
                return JsonResponse({"error": f"Missing column: {col}"}, status=400)

        count, errors = 0, []
        for idx, row in df.iterrows():
            try:
                class_code = str(row["class"]).strip()
                subject_name = str(row["subject"]).strip()

                subject = Subject.objects.filter(name__iexact=subject_name, classes__code__iexact=class_code).first()
                if not subject:
                    errors.append(f"Row {idx+1}: Subject '{subject_name}' not found in class '{class_code}'")
                    continue

                question = Question.objects.create(subject=subject, text=row["text"])

                options_map = {
                    "A": row["option_a"],
                    "B": row["option_b"],
                    "C": row["option_c"],
                    "D": row["option_d"],
                }
                correct_opt = str(row["correct_option"]).strip().upper()

                for key, value in options_map.items():
                    Option.objects.create(question=question, text=value, correct=(key == correct_opt))

                count += 1
            except Exception as e:
                errors.append(f"Row {idx+1}: {str(e)}")

        return JsonResponse({"success": f"Uploaded {count} questions", "errors": errors})
    except Exception as e:
        return JsonResponse({"error": str(e)}, status=500)


@api_view(["GET"])
def download_questions_template(request):
    rows = []
    for cls in SchoolClass.objects.all():
        for subj in cls.subjects.all():
            rows.append({
                "class": cls.code,
                "subject": subj.name,
                "text": "",
                "option_a": "",
                "option_b": "",
                "option_c": "",
                "option_d": "",
                "correct_option": "",
            })

    df = pd.DataFrame(rows, columns=["class", "subject", "text", "option_a", "option_b", "option_c", "option_d", "correct_option"])
    response = HttpResponse(content_type="application/vnd.openxmlformats-officedocument.spreadsheetml.sheet")
    response["Content-Disposition"] = 'attachment; filename="questions_template.xlsx"'
    df.to_excel(response, index=False)
    return response


@api_view(["GET"])
def export_questions(request):
    rows = []
    for q in Question.objects.prefetch_related("options", "subject__classes"):
        cls = q.subject.classes.first().code if q.subject.classes.exists() else ""
        opts = list(q.options.all())
        rows.append({
            "class": cls,
            "subject": q.subject.name,
            "text": q.text,
            "option_a": opts[0].text if len(opts) > 0 else "",
            "option_b": opts[1].text if len(opts) > 1 else "",
            "option_c": opts[2].text if len(opts) > 2 else "",
            "option_d": opts[3].text if len(opts) > 3 else "",
            "correct_option": next((chr(65+i) for i, o in enumerate(opts) if o.correct), ""),
        })

    df = pd.DataFrame(rows, columns=["class", "subject", "text", "option_a", "option_b", "option_c", "option_d", "correct_option"])
    response = HttpResponse(content_type="application/vnd.openxmlformats-officedocument.spreadsheetml.sheet")
    response["Content-Disposition"] = 'attachment; filename="questions_export.xlsx"'
    df.to_excel(response, index=False)
    return response


@api_view(["GET"])
def active_exam(request):
    active = ExamSession.objects.filter(is_active=True).first()
    if not active:
        return Response({"active": False, "message": "No active exams running"})
    return Response({"active": True, "exam": ExamSessionSerializer(active).data})


@api_view(["GET"])
def Student_report(request, exam_number):
    try:
        Student = Student.objects.get(exam_number=exam_number)
    except Student.DoesNotExist:
        return Response({"error": "Student not found"}, status=404)

    assigned_exams = StudentAssignedExam.objects.filter(Student=Student)
    from .serializers import StudentSerializer as StudentResultSerializer
    serializer = StudentResultSerializer(Student)

    not_written = [ae.subject.name for ae in assigned_exams if ae.exam_score is None]

    return Response({
        "Student": serializer.data,
        "not_written": not_written,
    })


@api_view(["GET"])
def class_report(request, class_id):
    try:
        school_class = SchoolClass.objects.get(id=class_id)
    except SchoolClass.DoesNotExist:
        return Response({"error": "Class not found"}, status=404)

    Students = Student.objects.filter(school_class=school_class)
    data = []
    for c in Students:
        exams = StudentAssignedExam.objects.filter(Student=c)
        subjects = []
        not_written = []
        for e in exams:
            if e.exam_score is not None:
                subjects.append({
                    "subject": e.subject.name,
                    "ca1": e.ca1_score,
                    "ca2": e.ca2_score,
                    "exam": e.exam_score,
                    "total": e.total()
                })
            else:
                not_written.append(e.subject.name)
        data.append({
            "exam_number": c.exam_number,
            "full_name": f"{c.surname} {c.firstname}",
            "subjects": subjects,
            "not_written": not_written
        })

    return Response({
        "class": school_class.code,
        "results": data
    })


@api_view(["POST"])
def end_exam(request, exam_id):
    try:
        exam = ExamSession.objects.get(id=exam_id, is_active=True)
    except ExamSession.DoesNotExist:
        return Response({"error": "Exam not found or already ended"}, status=404)

    exam.is_active = False
    exam.save()

    active_Students = StudentAssignedExam.objects.filter(
        academic_session=exam.academic_session,
        term=exam.term,
        submitted_at__isnull=True
    )
    for c in active_Students:
        c.submitted_at = timezone.now()
        c.save()

    return Response({"message": "Exam ended and all active Students submitted."})


@api_view(["GET"])
def class_subjects(request, pk):
    school_class = get_object_or_404(SchoolClass, pk=pk)
    subjects = school_class.subjects.all()
    serializer = SubjectSerializer(subjects, many=True)
    return Response(serializer.data)

@api_view(["GET"])
@permission_classes([AllowAny])
def active_exam(request):
    now = timezone.now()
    active_exam = None

    for exam in ExamSession.objects.filter(is_active=True, start_time__lte=now):
        if exam.calculate_end_time() and exam.calculate_end_time() >= now:
            active_exam = exam
            break

    if not active_exam:
        return Response({"active": False})

    # Build response for frontend
    subjects = [{"id": s.id, "name": s.name} for s in active_exam.subjects.all()]

    return Response({
        "active": True,
        "exam": {
            "id": active_exam.id,
            "academic_session_name": active_exam.academic_session.name if active_exam.academic_session else "",
            "term_name": active_exam.term.name if active_exam.term else "",
            "duration_minutes": active_exam.duration_minutes,
            "start_time": active_exam.start_time,
            "end_time": active_exam.calculate_end_time(),
            "subjects": subjects,
        }
    })

@api_view(["GET"])
@permission_classes([AllowAny])
def exam_students_activity(request, exam_id):
    students = StudentAssignedExam.objects.filter(exam_session_id=exam_id).select_related("student", "student__school_class")
    data = [
        {
            "exam_number": s.student.exam_number,
            "full_name": f"{s.student.surname} {s.student.firstname} {s.student.othernames}".strip(),
            "className": s.student.school_class.code if s.student.school_class else "N/A",
            "started": s.started,
            "connected": s.connected,
            "active": s.active,
            "ip_address": s.ip_address,
        }
        for s in students
    ]
    return Response(data)


class ActiveExamView(APIView):
    def get(self, request):
        now = timezone.now()
        active_exam = ExamSession.objects.filter(
            is_active=True,
            start_time__lte=now,
        ).first()  # Return only the first active exam

        if not active_exam:
            return Response({"active": False, "exam": None})

        serializer = ActiveExamSerializer(active_exam)
        return Response({"active": True, "exam": serializer.data})