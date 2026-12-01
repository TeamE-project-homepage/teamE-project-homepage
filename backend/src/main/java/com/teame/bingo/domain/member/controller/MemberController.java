package com.teame.bingo.domain.member.controller;

import java.util.UUID;

import com.teame.bingo.domain.member.dto.MemberResponse;
import com.teame.bingo.domain.member.service.MemberService;
import com.teame.bingo.global.response.ApiResponse;
import io.swagger.v3.oas.annotations.Operation;
import io.swagger.v3.oas.annotations.security.SecurityRequirement;
import io.swagger.v3.oas.annotations.tags.Tag;
import lombok.RequiredArgsConstructor;
import org.springframework.security.core.annotation.AuthenticationPrincipal;
import org.springframework.security.oauth2.jwt.Jwt;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RestController;

@Tag(name = "Member")
@SecurityRequirement(name = "bearerAuth")
@RestController
@RequestMapping("/api/me")
@RequiredArgsConstructor
public class MemberController {

    private final MemberService memberService;

    @Operation(
            summary = "Get the authenticated member's profile",
            description = "Uses the JWT subject and email. Creates a local profile if missing, with null name and district. "
                    + "Timestamps describe the local profile, not the Supabase account, and use the +09:00 offset. "
                    + "Bookmarks and recent searches are available from their existing endpoints.",
            responses = {
                @io.swagger.v3.oas.annotations.responses.ApiResponse(
                        responseCode = "200", description = "Member profile; email, name and district may be null"),
                @io.swagger.v3.oas.annotations.responses.ApiResponse(
                        responseCode = "401", description = "Authentication is required (COMMON_401)"),
                @io.swagger.v3.oas.annotations.responses.ApiResponse(
                        responseCode = "500", description = "An unexpected error occurred (COMMON_500)")
            })
    @GetMapping
    public ApiResponse<MemberResponse> getMember(@AuthenticationPrincipal Jwt jwt) {
        return ApiResponse.ok(memberService.getMember(
                UUID.fromString(jwt.getSubject()), jwt.getClaimAsString("email")));
    }
}
