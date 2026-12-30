package com.raveos.user.controller;

import com.raveos.security.UserPrincipal;
import com.raveos.user.dto.PasswordChangeRequest;
import com.raveos.user.dto.PersonalDataExportResponse;
import com.raveos.user.dto.PersonalProfileRequest;
import com.raveos.user.dto.ProfileUpdateResponse;
import com.raveos.user.dto.UserResponse;
import com.raveos.user.service.PersonalDataService;
import jakarta.validation.Valid;
import org.springframework.security.core.annotation.AuthenticationPrincipal;
import org.springframework.web.bind.annotation.DeleteMapping;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.PutMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RestController;

@RestController
@RequestMapping("/api/me")
public class PersonalDataController {

    private final PersonalDataService personalDataService;

    public PersonalDataController(PersonalDataService personalDataService) {
        this.personalDataService = personalDataService;
    }

    @PutMapping("/profile")
    public ProfileUpdateResponse updateProfile(
            @Valid @RequestBody PersonalProfileRequest request,
            @AuthenticationPrincipal UserPrincipal principal
    ) {
        return personalDataService.updateProfile(principal.getId(), request);
    }

    @PostMapping("/password")
    public ProfileUpdateResponse changePassword(
            @Valid @RequestBody PasswordChangeRequest request,
            @AuthenticationPrincipal UserPrincipal principal
    ) {
        return personalDataService.changePassword(principal.getId(), request);
    }

    @GetMapping("/export")
    public PersonalDataExportResponse export(@AuthenticationPrincipal UserPrincipal principal) {
        return personalDataService.export(principal.getId());
    }

    @PostMapping("/deletion-request")
    public UserResponse requestDeletion(@AuthenticationPrincipal UserPrincipal principal) {
        return personalDataService.requestDeletion(principal.getId());
    }

    @DeleteMapping("/deletion-request")
    public UserResponse cancelDeletion(@AuthenticationPrincipal UserPrincipal principal) {
        return personalDataService.cancelDeletion(principal.getId());
    }
}
