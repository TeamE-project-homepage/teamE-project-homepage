package com.teame.bingo.domain.member.service;

import static org.assertj.core.api.Assertions.assertThat;

import java.time.Instant;
import java.time.ZoneOffset;
import java.util.List;
import java.util.UUID;
import java.util.concurrent.CountDownLatch;
import java.util.concurrent.Executors;
import java.util.concurrent.TimeUnit;

import com.teame.bingo.domain.district.entity.District;
import com.teame.bingo.domain.member.dto.MemberResponse;
import com.teame.bingo.domain.member.entity.Member;
import com.teame.bingo.domain.member.repository.MemberRepository;
import com.teame.bingo.support.RepositoryTest;
import org.hibernate.Hibernate;
import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.test.autoconfigure.jdbc.AutoConfigureTestDatabase;
import org.springframework.boot.test.autoconfigure.orm.jpa.TestEntityManager;
import org.springframework.context.annotation.Import;
import org.springframework.test.context.TestPropertySource;
import org.springframework.transaction.PlatformTransactionManager;
import org.springframework.transaction.annotation.Propagation;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.transaction.support.TransactionTemplate;

@RepositoryTest
@AutoConfigureTestDatabase(replace = AutoConfigureTestDatabase.Replace.NONE)
@TestPropertySource(properties = {
        "spring.datasource.url=${MEMBER_TEST_DB_URL:jdbc:h2:mem:members;MODE=PostgreSQL;DB_CLOSE_DELAY=-1}",
        "spring.datasource.username=${MEMBER_TEST_DB_USERNAME:sa}",
        "spring.datasource.password=${MEMBER_TEST_DB_PASSWORD:}"
})
@Import(MemberService.class)
class MemberServiceTest {

    @Autowired
    private TestEntityManager tem;

    @Autowired
    private MemberRepository memberRepository;

    @Autowired
    private MemberService memberService;

    @Autowired
    private PlatformTransactionManager transactionManager;

    @Test
    void readsOnlyRequestedProfileAndFetchesDistrict() {
        District district = tem.persist(District.builder().code("11110")
                .nameEn("Jongno-gu").nameKo("종로구").build());
        Member owner = tem.persist(Member.builder().id(UUID.randomUUID()).name("Alex").district(district).build());
        tem.persist(Member.builder().id(UUID.randomUUID()).name("Other member").build());
        tem.flush();
        Instant createdAt = owner.getCreatedAt();
        Instant updatedAt = owner.getUpdatedAt();
        tem.clear();

        MemberResponse result = memberService.getMember(owner.getId(), "user@example.com");

        assertThat(result.memberId()).isEqualTo(owner.getId());
        assertThat(result.email()).isEqualTo("user@example.com");
        assertThat(result.name()).isEqualTo("Alex");
        assertThat(result.district().districtId()).isEqualTo(district.getId());
        assertThat(result.district().code()).isEqualTo("11110");
        assertThat(result.district().nameEn()).isEqualTo("Jongno-gu");
        assertThat(result.district().nameKo()).isEqualTo("종로구");
        assertThat(result.createdAt().toInstant()).isEqualTo(createdAt);
        assertThat(result.updatedAt().toInstant()).isEqualTo(updatedAt);
        assertThat(result.createdAt().getOffset()).isEqualTo(ZoneOffset.ofHours(9));
        assertThat(result.updatedAt().getOffset()).isEqualTo(ZoneOffset.ofHours(9));
        tem.clear();
        assertThat(Hibernate.isInitialized(memberRepository.findWithDistrictById(owner.getId())
                .orElseThrow().getDistrict())).isTrue();
    }

    @Test
    void firstReadCreatesIncompleteProfileAndRepeatedReadsPreserveTimestamps() {
        UUID memberId = UUID.randomUUID();

        MemberResponse first = memberService.getMember(memberId, "user@example.com");
        tem.flush();
        tem.clear();
        MemberResponse second = memberService.getMember(memberId, "updated@example.com");

        assertThat(first.memberId()).isEqualTo(memberId);
        assertThat(first.name()).isNull();
        assertThat(first.district()).isNull();
        assertThat(first.createdAt()).isNotNull();
        assertThat(first.updatedAt()).isNotNull();
        assertThat(second.createdAt()).isEqualTo(first.createdAt());
        assertThat(second.updatedAt()).isEqualTo(first.updatedAt());
        assertThat(second.email()).isEqualTo("updated@example.com");
        assertThat(memberRepository.findAll()).extracting(Member::getId).containsExactly(memberId);
    }

    @Test
    void repeatedReadsPreserveExistingNameDistrictAndTimestamps() {
        District district = tem.persist(District.builder().code("11110")
                .nameEn("Jongno-gu").nameKo("종로구").build());
        Member member = tem.persist(Member.builder().id(UUID.randomUUID()).name("Alex").district(district).build());
        tem.flush();
        tem.clear();

        MemberResponse first = memberService.getMember(member.getId(), null);
        tem.flush();
        tem.clear();
        MemberResponse second = memberService.getMember(member.getId(), null);

        assertThat(second).isEqualTo(first);
        assertThat(second.name()).isEqualTo("Alex");
        assertThat(second.district().districtId()).isEqualTo(district.getId());
        assertThat(second.email()).isNull();
    }

    @Test
    @Transactional(propagation = Propagation.NOT_SUPPORTED)
    void concurrentFirstReadsReturnTheSameProfile() throws Exception {
        UUID memberId = UUID.randomUUID();
        CountDownLatch ready = new CountDownLatch(2);
        CountDownLatch start = new CountDownLatch(1);
        TransactionTemplate transaction = new TransactionTemplate(transactionManager);

        try (var executor = Executors.newVirtualThreadPerTaskExecutor()) {
            var requests = List.of(1, 2).stream().map(index -> executor.submit(() -> {
                ready.countDown();
                if (!start.await(5, TimeUnit.SECONDS)) {
                    throw new IllegalStateException("Timed out waiting to start concurrent profile reads");
                }
                return memberService.getMember(memberId, "user@example.com");
            })).toList();
            assertThat(ready.await(5, TimeUnit.SECONDS)).isTrue();
            start.countDown();
            MemberResponse first = requests.getFirst().get(10, TimeUnit.SECONDS);
            assertThat(requests.getLast().get(10, TimeUnit.SECONDS)).isEqualTo(first);
            transaction.executeWithoutResult(status ->
                    assertThat(memberRepository.findAll()).extracting(Member::getId).containsExactly(memberId));
        } finally {
            start.countDown();
            transaction.executeWithoutResult(status -> memberRepository.deleteById(memberId));
        }
    }
}
