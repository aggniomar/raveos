package com.raveos.user.dto;

import com.raveos.user.entity.Role;
import jakarta.validation.constraints.Email;
import jakarta.validation.constraints.Size;

public record UserUpdateRequest(
        @Size(min = 2, max = 80) String name,
        @Email String email,
        @Size(min = 8, max = 72) String password,
        Role role,
        Boolean active
) {
}
