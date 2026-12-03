from rest_framework import serializers


class ChatRequestSerializer(serializers.Serializer):
    user_id = serializers.CharField()
    agent_id = serializers.CharField()
    query = serializers.CharField(allow_blank=True)  # Allow blank when using protocols
    agent_instructions = serializers.CharField(required=False, allow_blank=True)
    agent_description = serializers.CharField(required=False, allow_blank=True)
    agent_name = serializers.CharField(required=False, allow_blank=True)
    agent_role = serializers.CharField(required=False, allow_blank=True)
    ai_model_name = serializers.CharField(required=False, allow_blank=True)
    ai_model_provider = serializers.CharField(required=False, allow_blank=True)
    protocol_metadata = serializers.JSONField(required=False, allow_null=True)
    files = serializers.JSONField(required=False, allow_null=True)

    def validate(self, data):
        # If no protocol metadata and query is blank, that's an error
        if not data.get('protocol_metadata') and not data.get('query', '').strip():
            raise serializers.ValidationError("Query cannot be blank unless executing a protocol")
        return data


class ChatResponseSerializer(serializers.Serializer):
    response = serializers.CharField()


class TeamMemberSerializer(serializers.Serializer):
    """One cast member's config inside a team-chat request."""
    agent_id = serializers.CharField()
    agent_instructions = serializers.CharField(required=False, allow_blank=True)
    agent_description = serializers.CharField(required=False, allow_blank=True)
    agent_name = serializers.CharField(required=False, allow_blank=True)
    agent_role = serializers.CharField(required=False, allow_blank=True)
    ai_model_name = serializers.CharField(required=False, allow_blank=True)
    ai_model_provider = serializers.CharField(required=False, allow_blank=True)


class TeamChatRequestSerializer(serializers.Serializer):
    """v1.2.0 — Multi-agent collaborative chat request."""
    user_id = serializers.CharField()
    members = TeamMemberSerializer(many=True, min_length=2)
    query = serializers.CharField(allow_blank=True)
    protocol_metadata = serializers.JSONField(required=False, allow_null=True)
    files = serializers.JSONField(required=False, allow_null=True)

    def validate(self, data):
        if not data.get('protocol_metadata') and not data.get('query', '').strip():
            raise serializers.ValidationError("Query cannot be blank unless executing a protocol")
        return data
