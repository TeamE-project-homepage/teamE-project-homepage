package com.teame.bingo.domain.member.controller;

import static org.mockito.BDDMockito.given;
import static org.mockito.Mockito.verify;
import static org.mockito.Mockito.verifyNoInteractions;
import static org.springframework.security.test.web.servlet.request.SecurityMockMvcRequestPostProcessors.jwt;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.get;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.post;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.content;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.header;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.jsonPath;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.status;

import java.time.OffsetDateTime;
import java.util.Map;
import java.util.UUID;

import com.teame.bingo.domain.district.dto.DistrictResponse;
import com.teame.bingo.domain.member.dto.MemberResponse;
import com.teame.bingo.domain.member.service.MemberService;
import com.teame.bingo.global.config.SecurityConfig;
import com.teame.bingo.global.exception.SecurityExceptionHandler;
import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.test.autoconfigure.web.servlet.WebMvcTest;
import org.springframework.context.annotation.Import;
import org.springframework.http.HttpHeaders;
import org.springframework.security.oauth2.jwt.BadJwtException;
import org.springframework.security.oauth2.jwt.JwtDecoder;
import org.springframework.test.context.bean.override.mockito.MockitoBean;
import org.springframework.test.json.JsonCompareMode;
import org.springframework.test.web.servlet.MockMvc;

@WebMvcTest(controllers = MemberController.class, properties =
        "spring.security.oauth2.resourceserver.jwt.issuer-uri=https://test-project.supabase.co/auth/v1")
@Import({SecurityConfig.class, SecurityExceptionHandler.class})
class MemberControllerTest {

    private static final UUID MEMBER_ID = UUID.fromString("71ee995b-dc83-4c26-83fd-a02f568dc568");
    private static final OffsetDateTime TIME = OffsetDateTime.parse("2026-12-01T09:00:00+09:00");

    @Autowired
    private MockMvc mockMvc;

    @MockitoBean
    private MemberService memberService;

    @MockitoBean
    private JwtDecoder jwtDecoder;

    @Test
    void returnsOnlyProfileFieldsAndUsesJwtIdentityDespiteQueryParameters() throws Exception {
        given(memberService.getMember(MEMBER_ID, "user@example.com")).willReturn(new MemberResponse(
                MEMBER_ID, "user@example.com", "Alex",
                new DistrictResponse(1L, "11110", "Jongno-gu", "종로구"), TIME, TIME));

        mockMvc.perform(get("/api/me")
                        .param("memberId", UUID.randomUUID().toString())
                        .param("email", "other@example.com")
                        .with(jwt().jwt(token -> token.subject(MEMBER_ID.toString())
                                .claim("email", "user@example.com")
                                .claim("user_metadata", Map.of("name", "Untrusted name")))))
                .andExpect(status().isOk())
                .andExpect(content().json("""
                        {
                          "success": true,
                          "data": {
                            "memberId": "71ee995b-dc83-4c26-83fd-a02f568dc568",
                            "email": "user@example.com",
                            "name": "Alex",
                            "district": {"districtId": 1, "code": "11110", "nameEn": "Jongno-gu", "nameKo": "종로구"},
                            "createdAt": "2026-12-01T09:00:00+09:00",
                            "updatedAt": "2026-12-01T09:00:00+09:00"
                          }
                        }
                        """, JsonCompareMode.STRICT));

        verify(memberService).getMember(MEMBER_ID, "user@example.com");
    }

    @Test
    void returnsNullFieldsForIncompleteProfileAndMissingEmailClaim() throws Exception {
        given(memberService.getMember(MEMBER_ID, null))
                .willReturn(new MemberResponse(MEMBER_ID, null, null, null, TIME, TIME));

        mockMvc.perform(get("/api/me").with(jwt().jwt(token -> token.subject(MEMBER_ID.toString()))))
                .andExpect(status().isOk())
                .andExpect(content().json("""
                        {"success":true,"data":{
                          "memberId":"71ee995b-dc83-4c26-83fd-a02f568dc568",
                          "email":null,"name":null,"district":null,
                          "createdAt":"2026-12-01T09:00:00+09:00","updatedAt":"2026-12-01T09:00:00+09:00"
                        }}
                        """, JsonCompareMode.STRICT));
    }

    @Test
    void rejectsMissingTokenBeforeCallingService() throws Exception {
        mockMvc.perform(get("/api/me"))
                .andExpect(status().isUnauthorized())
                .andExpect(header().string(HttpHeaders.WWW_AUTHENTICATE, "Bearer"))
                .andExpect(jsonPath("$.error.code").value("COMMON_401"));

        verifyNoInteractions(memberService);
    }

    @Test
    void rejectsInvalidTokenBeforeCallingService() throws Exception {
        given(jwtDecoder.decode("invalid-token")).willThrow(new BadJwtException("Invalid token"));

        mockMvc.perform(get("/api/me").header(HttpHeaders.AUTHORIZATION, "Bearer invalid-token"))
                .andExpect(status().isUnauthorized())
                .andExpect(jsonPath("$.error.code").value("COMMON_401"));

        verifyNoInteractions(memberService);
    }

    @Test
    void rejectsUnsupportedMethod() throws Exception {
        mockMvc.perform(post("/api/me").with(jwt().jwt(token -> token.subject(MEMBER_ID.toString()))))
                .andExpect(status().isMethodNotAllowed())
                .andExpect(jsonPath("$.error.code").value("COMMON_405"));

        verifyNoInteractions(memberService);
    }
}
