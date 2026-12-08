package com.teame.bingo.domain.member.converter;

import java.time.ZoneOffset;

import com.teame.bingo.domain.district.converter.DistrictConverter;
import com.teame.bingo.domain.member.dto.MemberResponse;
import com.teame.bingo.domain.member.entity.Member;

public final class MemberConverter {

    private static final ZoneOffset SEOUL_OFFSET = ZoneOffset.ofHours(9);

    private MemberConverter() {
    }

    public static MemberResponse toMemberResponse(Member member, String email) {
        return new MemberResponse(
                member.getId(), email, member.getName(),
                member.getDistrict() == null ? null : DistrictConverter.toDistrictResponse(member.getDistrict()),
                member.getCreatedAt().atOffset(SEOUL_OFFSET), member.getUpdatedAt().atOffset(SEOUL_OFFSET));
    }
}
