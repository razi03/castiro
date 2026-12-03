from django.urls import path
from .views import ChatAPIView, TeamChatAPIView, health_check, health_check_detailed

urlpatterns = [
    path('chat/', ChatAPIView.as_view(), name='chat'),
    path('team-chat/', TeamChatAPIView.as_view(), name='team_chat'),
    path('health/', health_check, name='health_check'),
    path('health/detailed/', health_check_detailed, name='health_check_detailed'),
]
