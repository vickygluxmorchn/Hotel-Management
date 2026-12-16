import re

from django.contrib.auth import get_user_model
from rest_framework import serializers

from .validators import validate_mobile, validate_strong_password

User = get_user_model()
STAFF_ROLES = ["waiter", "cashier", "chef", "caretaker"]


class UserSerializer(serializers.ModelSerializer):
    class Meta:
        model = User
        fields = ["id", "username", "full_name", "mobile", "role", "is_active", "date_joined"]
        read_only_fields = ["id", "date_joined"]


class RegisterSerializer(serializers.ModelSerializer):
    full_name = serializers.CharField(max_length=120)
    mobile = serializers.CharField(max_length=15)
    role = serializers.ChoiceField(choices=[(r, r.title()) for r in STAFF_ROLES])
    password = serializers.CharField(write_only=True)
    confirm_password = serializers.CharField(write_only=True)

    class Meta:
        model = User
        fields = ["username", "full_name", "mobile", "role", "password", "confirm_password"]

    def validate_username(self, value):
        value = value.strip()
        if not re.fullmatch(r"[A-Za-z0-9_.]{4,30}", value):
            raise serializers.ValidationError("Username must be 4-30 characters: letters, numbers, _ or .")
        if User.objects.filter(username__iexact=value).exists():
            raise serializers.ValidationError("This username is already taken.")
        return value

    def validate_mobile(self, value):
        value = validate_mobile(value)
        if User.objects.filter(mobile=value).exists():
            raise serializers.ValidationError("This mobile number is already registered.")
        return value

    def validate_password(self, value):
        return validate_strong_password(value)

    def validate(self, data):
        if data["password"] != data["confirm_password"]:
            raise serializers.ValidationError({"confirm_password": "Passwords do not match."})
        return data

    def create(self, validated_data):
        validated_data.pop("confirm_password")
        password = validated_data.pop("password")
        user = User(**validated_data)
        user.set_password(password)
        user.save()
        return user
