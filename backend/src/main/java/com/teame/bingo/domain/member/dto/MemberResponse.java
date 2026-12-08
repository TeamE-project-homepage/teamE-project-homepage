package com.teame.bingo.domain.member.dto;

import java.time.OffsetDateTime;
import java.util.UUID;

import com.teame.bingo.domain.district.dto.DistrictResponse;

public record MemberResponse(UUID memberId, String email, String name, DistrictResponse district,
        OffsetDateTime createdAt, OffsetDateTime updatedAt) {
}
