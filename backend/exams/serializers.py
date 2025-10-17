from rest_framework import serializers
from .models import (
    AcademicSession, Term, SchoolClass, Subject,
    Student, StudentAssignedExam, SchoolInfo,
    ExamSession, Question, ExamSessionClassSubject, Option,
    

)


# -------------------- Academic & School Models --------------------

class AcademicSessionSerializer(serializers.ModelSerializer):
    class Meta:
        model = AcademicSession
        fields = "__all__"


class TermSerializer(serializers.ModelSerializer):
    session_name = serializers.CharField(source="session.name", read_only=True)

    class Meta:
        model = Term
        fields = "__all__"


class SchoolClassSerializer(serializers.ModelSerializer):
    class Meta:
        model = SchoolClass
        fields = ["id", "code", "description"]


# -------------------- Subject --------------------

class SubjectSerializer(serializers.ModelSerializer):
    classes = SchoolClassSerializer(many=True, read_only=True)
    class_ids = serializers.PrimaryKeyRelatedField(
        many=True, source="classes", queryset=SchoolClass.objects.all(), write_only=True
    )

    class Meta:
        model = Subject
        fields = ["id", "name", "classes", "class_ids"]


# -------------------- Student & Assigned Exams --------------------

class StudentSerializer(serializers.ModelSerializer):
    class_group_name = serializers.CharField(source="school_class.code", read_only=True)

    class Meta:
        model = Student
        fields = "__all__"
        read_only_fields = ["exam_number"]


class StudentAssignedExamSerializer(serializers.ModelSerializer):
    Student_name = serializers.SerializerMethodField()
    subject_name = serializers.CharField(source="subject.name", read_only=True)

    class Meta:
        model = StudentAssignedExam
        fields = "__all__"

    def get_Student_name(self, obj):
        return f"{obj.Student.surname} {obj.Student.firstname}"


# -------------------- School Info --------------------

class SchoolInfoSerializer(serializers.ModelSerializer):
    class Meta:
        model = SchoolInfo
        fields = "__all__"


# -------------------- Questions & Options --------------------

class OptionSerializer(serializers.ModelSerializer):
    class Meta:
        model = Option
        fields = ["id", "text", "correct"]


class QuestionSerializer(serializers.ModelSerializer):
    options = OptionSerializer(many=True)
    subject_name = serializers.CharField(source="subject.name", read_only=True)
    school_class = serializers.SerializerMethodField()

    class Meta:
        model = Question
        fields = ["id", "subject", "subject_name", "school_class", "text", "options", "created_at"]

    def get_school_class(self, obj):
        first_class = obj.subject.classes.first()
        return first_class.code if first_class else None

    def create(self, validated_data):
        options_data = validated_data.pop("options", [])
        question = Question.objects.create(**validated_data)
        for option in options_data:
            Option.objects.create(question=question, **option)
        return question

    def update(self, instance, validated_data):
        options_data = validated_data.pop("options", [])
        instance.text = validated_data.get("text", instance.text)
        instance.subject = validated_data.get("subject", instance.subject)
        instance.save()

        instance.options.all().delete()
        for option in options_data:
            Option.objects.create(question=instance, **option)

        return instance


# -------------------- Exam Session Mappings --------------------

class ExamSessionMappingSerializer(serializers.ModelSerializer):
    school_class = SchoolClassSerializer()
    subject = SubjectSerializer()

    class Meta:
        model = ExamSessionClassSubject
        fields = ["id", "school_class", "subject"]


class ExamSessionClassSubjectSerializer(serializers.ModelSerializer):
    class Meta:
        model = ExamSessionClassSubject
        fields = ["id", "school_class", "subject"]



class ExamSessionSerializer(serializers.ModelSerializer):
    class Meta:
        model = ExamSession
        fields = "__all__"


# -------------------- Results --------------------

class ResultSerializer(serializers.ModelSerializer):
    exam_number = serializers.CharField(source="Student.exam_number", read_only=True)
    name = serializers.SerializerMethodField()
    subject = serializers.CharField(source="subject.name", read_only=True)
    total = serializers.SerializerMethodField()

    class Meta:
        model = StudentAssignedExam
        fields = [
            "exam_number",
            "name",
            "subject",
            "ca1_score",
            "ca2_score",
            "exam_score",
            "total",
        ]

    def get_name(self, obj):
        return f"{obj.Student.surname} {obj.Student.firstname}"

    def get_total(self, obj):
        return obj.total()


class ActiveExamSerializer(serializers.ModelSerializer):
    end_time = serializers.SerializerMethodField()
    academic_session_name = serializers.CharField(source="academic_session.name", default="")
    term_name = serializers.CharField(source="term.name", default="")

    class Meta:
        model = ExamSession
        fields = [
            "id",
            "academic_session_name",
            "term_name",
            "start_time",
            "duration_minutes",
            "end_time",
        ]

    def get_end_time(self, obj):
        return obj.calculate_end_time()