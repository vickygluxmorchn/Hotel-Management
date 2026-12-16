from rest_framework import serializers

from .models import LeaveRequest


class LeaveSerializer(serializers.ModelSerializer):
    employee_name = serializers.SerializerMethodField()
    employee_role = serializers.CharField(source="employee.get_role_display", read_only=True)
    leave_type_label = serializers.CharField(source="get_leave_type_display", read_only=True)
    status_label = serializers.CharField(source="get_status_display", read_only=True)
    reviewed_by_name = serializers.SerializerMethodField()

    class Meta:
        model = LeaveRequest
        fields = ["id", "employee", "employee_name", "employee_role", "leave_type", "leave_type_label",
                  "start_date", "end_date", "reason", "status", "status_label",
                  "reviewed_by_name", "created_at"]
        read_only_fields = ["employee", "status", "reviewed_by_name", "created_at"]

    def get_employee_name(self, obj):
        return obj.employee.full_name or obj.employee.username

    def get_reviewed_by_name(self, obj):
        return obj.reviewed_by.username if obj.reviewed_by else ""

    def validate(self, data):
        start = data.get("start_date", getattr(self.instance, "start_date", None))
        end = data.get("end_date", getattr(self.instance, "end_date", None))
        if start and end and end < start:
            raise serializers.ValidationError({"end_date": "End date cannot be before start date."})
        return data
