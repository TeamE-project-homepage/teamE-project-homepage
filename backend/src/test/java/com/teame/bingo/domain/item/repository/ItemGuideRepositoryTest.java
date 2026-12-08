package com.teame.bingo.domain.item.repository;

import static org.assertj.core.api.Assertions.assertThat;

import java.time.LocalDate;
import java.util.List;
import java.util.Optional;

import org.hibernate.Hibernate;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.test.autoconfigure.orm.jpa.TestEntityManager;

import com.teame.bingo.domain.item.entity.Category;
import com.teame.bingo.domain.item.entity.ConditionCheck;
import com.teame.bingo.domain.item.entity.DisposalType;
import com.teame.bingo.domain.item.entity.GuideStep;
import com.teame.bingo.domain.item.entity.Item;
import com.teame.bingo.domain.item.enums.Recyclable;
import com.teame.bingo.support.RepositoryTest;

@RepositoryTest
class ItemGuideRepositoryTest {

    @Autowired
    private TestEntityManager tem;

    @Autowired
    private ItemRepository itemRepository;

    @Autowired
    private GuideStepRepository guideStepRepository;

    @Autowired
    private ConditionCheckRepository conditionCheckRepository;

    private Category category;
    private DisposalType type;

    @BeforeEach
    void setUp() {
        category = tem.persist(Category.builder().code("PL").name("Plastic").build());
        type = tem.persist(DisposalType.builder().code("RECYCLABLE").name("Recyclable Waste").build());
    }

    @Test
    void fetchesCategoryAndDisposalTypeForItemDetail() {
        Item item = persistItem("Bottle");
        tem.flush();
        tem.clear();

        Optional<Item> result = itemRepository.findWithCategoryAndDisposalTypeById(item.getId());

        assertThat(result).isPresent();
        assertThat(Hibernate.isInitialized(result.get().getCategory())).isTrue();
        assertThat(Hibernate.isInitialized(result.get().getDisposalType())).isTrue();
    }

    @Test
    void returnsStepsOfTheItemInStepOrder() {
        Item bottle = persistItem("Bottle");
        Item cup = persistItem("Cup");
        tem.persist(GuideStep.builder().item(bottle).stepOrder(2).description("Remove label").build());
        tem.persist(GuideStep.builder().item(cup).stepOrder(1).description("Cup step").build());
        tem.persist(GuideStep.builder().item(bottle).stepOrder(1).description("Empty & rinse").build());
        tem.flush();
        tem.clear();

        List<GuideStep> result = guideStepRepository.findAllByItemIdOrderByStepOrderAsc(bottle.getId());

        assertThat(result).extracting(GuideStep::getDescription).containsExactly("Empty & rinse", "Remove label");
    }

    @Test
    void returnsChecksOfTheItemInSortOrder() {
        Item bottle = persistItem("Bottle");
        Item cup = persistItem("Cup");
        tem.persist(ConditionCheck.builder().item(bottle).sortOrder(2).label("Label removed").build());
        tem.persist(ConditionCheck.builder().item(cup).sortOrder(1).label("Cup check").build());
        tem.persist(ConditionCheck.builder().item(bottle).sortOrder(1).label("Empty & rinsed").build());
        tem.flush();
        tem.clear();

        List<ConditionCheck> result = conditionCheckRepository.findAllByItemIdOrderBySortOrderAscIdAsc(bottle.getId());

        assertThat(result).extracting(ConditionCheck::getLabel).containsExactly("Empty & rinsed", "Label removed");
    }

    @Test
    void returnsEmptyListsWhenItemHasNoGuide() {
        Item item = persistItem("Bottle");
        tem.flush();
        tem.clear();

        assertThat(guideStepRepository.findAllByItemIdOrderByStepOrderAsc(item.getId())).isEmpty();
        assertThat(conditionCheckRepository.findAllByItemIdOrderBySortOrderAscIdAsc(item.getId())).isEmpty();
    }

    private Item persistItem(String name) {
        return tem.persist(Item.builder()
                .itemKey("key_" + name).category(category).disposalType(type)
                .name(name).recyclable(Recyclable.RECYCLABLE).clipPrompt("a photo of " + name)
                .sourceName("Source").sourceUrl("https://example.com").verifiedAt(LocalDate.of(2026, 11, 19))
                .build());
    }
}
