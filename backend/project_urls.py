from django.urls import path, include
from django.contrib import admin
from django.views.generic import TemplateView
from django.conf import settings
from django.conf.urls.static import static
from rest_framework_simplejwt.views import (
    TokenObtainPairView,
    TokenRefreshView,
    TokenVerifyView,
)

from exams.views import StudentLoginView
from rest_framework_simplejwt.views import TokenObtainPairView, TokenRefreshView

urlpatterns = [
    # React frontend entrypoint (index.html)
    path("", TemplateView.as_view(template_name="index.html"), name="home"),

    # Django admin
    path("admin/", admin.site.urls),

    # App APIs
    path("api/", include("exams.urls")),
    
    

    # Student authentication (for CBT login)
    path("api/login/", StudentLoginView.as_view(), name="Student-login"),
    path("api/admin/login/", TokenObtainPairView.as_view(), name="admin-login"),
    path("api/admin/refresh/", TokenRefreshView.as_view(), name="admin-refresh"),
    path("api/admin/verify/", TokenVerifyView.as_view(), name="admin-verify"),
    # Admin authentication (JWT)
    path("login/", TokenObtainPairView.as_view(), name="token_obtain_pair"),
    path("token/refresh/", TokenRefreshView.as_view(), name="token_refresh"),    
    path("api/token/", TokenObtainPairView.as_view(), name="token_obtain_pair"),
    path("api/token/refresh/", TokenRefreshView.as_view(), name="token_refresh"),
    path("api/token/verify/", TokenVerifyView.as_view(), name="token_verify"),
]

# Serve media files during development
if settings.DEBUG:
    urlpatterns += static(settings.MEDIA_URL, document_root=settings.MEDIA_ROOT)
