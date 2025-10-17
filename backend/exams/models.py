from django.db import models
from django.utils import timezone
from django.db.models import JSONField



# -----------------------------
# School Info
# -----------------------------
class SchoolInfo(models.Model):
    school_name = models.CharField(max_length=255)
    address = models.TextField()
    motto = models.CharField(max_length=255, blank=True, null=True)
    badge = models.ImageField(upload_to="badges/", blank=True, null=True)
    session = models.CharField(max_length=20)  # e.g. 2025/2026
    term = models.CharField(
        max_length=20,
        choices=[
            ("First Term", "First Term"),
            ("Second Term", "Second Term"),
            ("Third Term", "Third Term"),
        ],
    )
    created_at = models.DateTimeField(auto_now_add=True)
    updated_at = models.DateTimeField(auto_now=True)

    def __str__(self):
        return f"{self.school_name} - {self.session} ({self.term})"


# -----------------------------
# Academic structure
# -----------------------------
class AcademicSession(models.Model):
    name = models.CharField(max_length=32, unique=True)  # e.g., 2025/2026
    start_year = models.IntegerField()

    def __str__(self):
        return self.name


class Term(models.Model):
    session = models.ForeignKey(AcademicSession, related_name="terms", on_delete=models.CASCADE)
    name = models.CharField(
        max_length=32,
        choices=[
            ("First Term", "First Term"),
            ("Second Term", "Second Term"),
            ("Third Term", "Third Term"),
        ],
    )

    def __str__(self):
        return f"{self.session.name} - {self.name}"


# -----------------------------
# Subjects & Classes
# -----------------------------
class Subject(models.Model):
    name = models.CharField(max_length=128)

    def __str__(self):
        return self.name


class SchoolClass(models.Model):
    code = models.CharField(max_length=32, unique=True)  # e.g., JSS1A
    description = models.CharField(max_length=128, blank=True)
    subjects = models.ManyToManyField("Subject", related_name="classes")  # ✅ fixed (string reference)

    def __str__(self):
        return self.code


# -----------------------------
# Student (Student)
# -----------------------------
class Student(models.Model):
    exam_number = models.CharField(max_length=64, unique=True, editable=False)  # auto-generated
    surname = models.CharField(max_length=128)
    firstname = models.CharField(max_length=128)
    othernames = models.CharField(max_length=256, blank=True)
    gender = models.CharField(max_length=10, blank=True)
    school_class = models.ForeignKey(
        SchoolClass, null=True, on_delete=models.SET_NULL, related_name="Students"
    )
    passport = models.ImageField(upload_to="passports/", blank=True, null=True)
    schoolinfo = models.ForeignKey(SchoolInfo, on_delete=models.CASCADE, null=True, blank=True)
    created_at = models.DateTimeField(default=timezone.now)

    def save(self, *args, **kwargs):
        # Autogenerate exam number format: 2025/JSS1A/001
        if not self.exam_number and self.school_class:
            year = str(timezone.now().year)
            count = Student.objects.filter(school_class=self.school_class).count() + 1
            self.exam_number = f"{year}/{self.school_class.code}/{count:03d}"
        super().save(*args, **kwargs)

    def __str__(self):
        return f"{self.exam_number} - {self.surname} {self.firstname}"


# -----------------------------
# Questions + Options
# -----------------------------
class Question(models.Model):
    subject = models.ForeignKey(Subject, on_delete=models.CASCADE, related_name="questions")
    school_class = models.ForeignKey(SchoolClass, on_delete=models.CASCADE, null=True, blank=True)
    text = models.TextField()  # supports rich text (HTML)
    created_at = models.DateTimeField(auto_now_add=True)

    def __str__(self):
        return f"{self.subject.name} - {self.text[:50]}..."


class Option(models.Model):
    question = models.ForeignKey(Question, on_delete=models.CASCADE, related_name="options")
    text = models.TextField()  # supports formatted HTML
    correct = models.BooleanField(default=False)  # stored for grading, hidden from students

    def __str__(self):
        # Only show text snippet; never reveal correctness
        return f"{self.text[:30]}..."


# -----------------------------
# Exam session (schedule)
# -----------------------------
class ExamSession(models.Model):
    academic_session = models.ForeignKey(AcademicSession, on_delete=models.CASCADE, null=True, blank=True)
    term = models.ForeignKey(Term, on_delete=models.CASCADE, null=True, blank=True)
    classes = models.ManyToManyField(SchoolClass, related_name="exam_sessions")
    subjects = models.ManyToManyField(Subject, related_name="exam_sessions")
    start_time = models.DateTimeField(null=True, blank=True)
    duration_minutes = models.PositiveIntegerField(default=60)
    is_active = models.BooleanField(default=False)
    created_at = models.DateTimeField(auto_now_add=True)  
    updated_at = models.DateTimeField(auto_now=True)

    def calculate_end_time(self):
        if self.start_time:
            return self.start_time + timezone.timedelta(minutes=self.duration_minutes)
        return None

    def __str__(self):
        return f"Exam {self.academic_session.name} - {self.term.name}"

# -----------------------------
# Student assigned subjects + scores
# -----------------------------
class StudentAssignedExam(models.Model):
    student = models.ForeignKey(Student, on_delete=models.CASCADE)
    exam_session = models.ForeignKey(ExamSession, on_delete=models.CASCADE)
    academic_session = models.ForeignKey(AcademicSession, null=True, blank=True, on_delete=models.SET_NULL)
    term = models.ForeignKey(Term, null=True, blank=True, on_delete=models.SET_NULL)
    subject = models.ForeignKey(Subject, on_delete=models.CASCADE)
    started = models.BooleanField(default=False)
    connected = models.BooleanField(default=False)
    active = models.BooleanField(default=False)
    ip_address = models.GenericIPAddressField(null=True, blank=True)
    can_relogin = models.BooleanField(default=False)
    submitted_at = models.DateTimeField(null=True, blank=True)
    temp_answers = models.JSONField(default=dict, blank=True)

    def save(self, *args, **kwargs):
        # 1️⃣ Use student school info first
        if not self.academic_session:
            if self.exam_session and self.exam_session.academic_session:
                self.academic_session = self.exam_session.academic_session
            elif hasattr(self.student, "schoolinfo") and self.student.schoolinfo:
                self.academic_session = AcademicSession.objects.filter(
                    name=self.student.schoolinfo.session
                ).first()

        if not self.term:
            if self.exam_session and self.exam_session.term:
                self.term = self.exam_session.term
            elif hasattr(self.student, "schoolinfo") and self.student.schoolinfo:
                self.term = Term.objects.filter(
                    name=self.student.schoolinfo.term,
                    session__name=self.student.schoolinfo.session
                ).first()


        super().save(*args, **kwargs)


# -----------------------------
# Class-subject mapping in exam sessions
# -----------------------------
class ExamSessionClassSubject(models.Model):
    exam_session = models.ForeignKey(ExamSession, related_name="mappings", on_delete=models.CASCADE)
    school_class = models.ForeignKey("SchoolClass", on_delete=models.CASCADE)
    subject = models.ForeignKey("Subject", on_delete=models.CASCADE)

    def __str__(self):
        return f"{self.exam_session} | {self.school_class.code} - {self.subject.name}"


