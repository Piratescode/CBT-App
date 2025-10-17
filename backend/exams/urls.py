# backend/exams/urls.py
from django.urls import path, include
from rest_framework.routers import DefaultRouter
from rest_framework_simplejwt.views import TokenObtainPairView, TokenRefreshView

from .views import (
    AcademicSessionViewSet, TermViewSet, SchoolClassViewSet,
    SubjectViewSet, StudentViewSet, StudentAssignedExamViewSet,
    SchoolInfoViewSet, ExamSessionViewSet, QuestionViewSet,
    BulkStudentUploadView, class_results, bulk_upload_questions,
    download_questions_template, active_exam, Student_report,
    class_report, export_questions, class_subjects, exam_students_activity,
    StudentLoginView, ActiveExamView
)

router = DefaultRouter()
router.register("sessions", AcademicSessionViewSet, basename="sessions")
router.register("terms", TermViewSet, basename="terms")
router.register("classes", SchoolClassViewSet, basename="classes")
router.register("subjects", SubjectViewSet, basename="subjects")
router.register("students", StudentViewSet, basename="students")
router.register("student-exams", StudentAssignedExamViewSet, basename="student-exams")
router.register("school-info", SchoolInfoViewSet, basename="schoolinfo")
router.register("exam-sessions", ExamSessionViewSet, basename="exam-sessions")
router.register("questions", QuestionViewSet, basename="questions")

urlpatterns = [
    path("", include(router.urls)),

    # Auth endpoints
    path("api/admin/login/", TokenObtainPairView.as_view(), name="admin-login"),
    path("api/admin/refresh/", TokenRefreshView.as_view(), name="admin-refresh"),
    path("api/student/login/", StudentLoginView.as_view(), name="student-login"),

    # Bulk uploads & utilities
    path("students/bulk-upload/", BulkStudentUploadView.as_view(), name="bulk-upload-students"),
    path("questions/bulk-upload/", bulk_upload_questions, name="bulk-upload-questions"),
    path("questions/template/", download_questions_template, name="download-questions-template"),
    path("questions/export/", export_questions, name="export-questions"),

    # Reports
    path("reports/student/<str:exam_number>/", Student_report, name="student-report"),
    path("reports/class/<int:class_id>/", class_report, name="class-report"),

    # Class-specific subjects & results
    path("classes/<int:pk>/subjects/", class_subjects, name="class-subjects"),
    path("classes/<int:class_id>/results/", class_results, name="class-results"),

    # ---------------- Exam endpoints (API matches /api/exams) ----------------
    path("api/exams/active/", active_exam, name="active-exam"),
    path("active-exam/", ActiveExamView.as_view(), name="active-exam"),
    path("api/exams/<int:exam_id>/students/", exam_students_activity, name="exam-students"),]
