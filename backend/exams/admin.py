from django.contrib import admin
from .models import Student, ExamSession, Subject, Question

admin.site.register([Student, ExamSession, Subject, Question])
