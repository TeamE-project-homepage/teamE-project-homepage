package com.teame.bingo.domain.member.service;

import java.util.UUID;

import com.teame.bingo.domain.member.converter.MemberConverter;
import com.teame.bingo.domain.member.dto.MemberResponse;
import com.teame.bingo.domain.member.entity.Member;
import com.teame.bingo.domain.member.repository.MemberRepository;
import lombok.RequiredArgsConstructor;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

@Service
@RequiredArgsConstructor
public class MemberService {

    private final MemberRepository memberRepository;

    // A Supabase user may not have a local profile until their first personal API request.
    @Transactional
    public MemberResponse getMember(UUID memberId, String email) {
        Member member = memberRepository.findWithDistrictById(memberId).orElseGet(() -> {
            memberRepository.insertIfAbsent(memberId);
            return memberRepository.findWithDistrictById(memberId)
                    .orElseThrow(() -> new IllegalStateException("Member profile was not created"));
        });
        return MemberConverter.toMemberResponse(member, email);
    }
}
