package com.teame.bingo.domain.item.service;

import static org.assertj.core.api.Assertions.assertThat;
import static org.assertj.core.api.Assertions.assertThatThrownBy;
import static org.mockito.BDDMockito.given;
import static org.mockito.Mockito.verifyNoInteractions;

import java.util.List;
import java.util.Optional;

import org.junit.jupiter.api.Test;
import org.junit.jupiter.api.extension.ExtendWith;
import org.junit.jupiter.params.ParameterizedTest;
import org.junit.jupiter.params.provider.NullSource;
import org.junit.jupiter.params.provider.ValueSource;
import org.mockito.InjectMocks;
import org.mockito.Mock;
import org.mockito.junit.jupiter.MockitoExtension;

import com.teame.bingo.domain.item.dto.ConditionCheckResponse;
import com.teame.bingo.domain.item.dto.GuideStepResponse;
import com.teame.bingo.domain.item.dto.ItemDetailResponse;
import com.teame.bingo.domain.item.dto.ItemSummaryResponse;
import com.teame.bingo.domain.item.dto.SearchItemResponse;
import com.teame.bingo.domain.item.dto.SearchResponse;
import com.teame.bingo.domain.item.entity.Category;
import com.teame.bingo.domain.item.entity.ConditionCheck;
import com.teame.bingo.domain.item.entity.DisposalType;
import com.teame.bingo.domain.item.entity.GuideStep;
import com.teame.bingo.domain.item.entity.Item;
import com.teame.bingo.domain.item.enums.Recyclable;
import com.teame.bingo.domain.item.repository.CategoryRepository;
import com.teame.bingo.domain.item.repository.ConditionCheckRepository;
import com.teame.bingo.domain.item.repository.GuideStepRepository;
import com.teame.bingo.domain.item.repository.ItemRepository;
import com.teame.bingo.domain.item.repository.ItemSearchRow;
import com.teame.bingo.global.exception.CustomException;
import com.teame.bingo.global.exception.ErrorCode;

@ExtendWith(MockitoExtension.class)
class ItemServiceTest {

    @Mock
    private ItemRepository itemRepository;

    @Mock
    private CategoryRepository categoryRepository;

    @Mock
    private GuideStepRepository guideStepRepository;

    @Mock
    private ConditionCheckRepository conditionCheckRepository;

    @InjectMocks
    private ItemService itemService;

    @Test
    void getItemsMapsRepositoryOrderToSummaries() {
        Category plastic = Category.builder().id(1L).code("PL").name("Plastic").build();
        Category glass = Category.builder().id(2L).code("GL").name("Glass").build();
        DisposalType type = DisposalType.builder().id(3L).code("RECYCLABLE").name("Recyclable Waste").build();
        given(itemRepository.findAllOrderByCategoryAndName()).willReturn(List.of(
                Item.builder().id(11L).category(plastic).disposalType(type).name("Cup").build(),
                Item.builder().id(10L).category(glass).disposalType(type).name("Bottle").build()));

        List<ItemSummaryResponse> result = itemService.getItems();

        assertThat(result).extracting(ItemSummaryResponse::name).containsExactly("Cup", "Bottle");
        assertThat(result.get(0).itemId()).isEqualTo(11L);
        assertThat(result.get(0).categoryId()).isEqualTo(1L);
        assertThat(result.get(0).categoryCode()).isEqualTo("PL");
        assertThat(result.get(0).categoryName()).isEqualTo("Plastic");
        assertThat(result.get(0).disposalTypeId()).isEqualTo(3L);
    }

    @Test
    void getItemsReturnsEmptyListWhenNoItems() {
        given(itemRepository.findAllOrderByCategoryAndName()).willReturn(List.of());

        assertThat(itemService.getItems()).isEmpty();
    }

    @Test
    void getItemReturnsItemWithDisposalGuide() {
        Category category = Category.builder().id(1L).code("PL").name("Plastic").build();
        DisposalType type = DisposalType.builder().id(3L).code("RECYCLABLE").name("Recyclable Waste").build();
        Item item = Item.builder().id(10L).category(category).disposalType(type).name("Bottle")
                .recyclable(Recyclable.CONDITIONAL).statusNote("if clean").caution("Use the clear PET bin.").build();
        given(itemRepository.findWithCategoryAndDisposalTypeById(10L)).willReturn(Optional.of(item));
        given(guideStepRepository.findAllByItemIdOrderByStepOrderAsc(10L)).willReturn(List.of(
                GuideStep.builder().id(1L).item(item).stepOrder(1).description("Empty & rinse").build(),
                GuideStep.builder().id(2L).item(item).stepOrder(2).description("Remove label").build()));
        given(conditionCheckRepository.findAllByItemIdOrderBySortOrderAscIdAsc(10L)).willReturn(List.of(
                ConditionCheck.builder().id(5L).item(item).sortOrder(1).label("Empty & rinsed").build()));

        ItemDetailResponse result = itemService.getItem(10L);

        assertThat(result.itemId()).isEqualTo(10L);
        assertThat(result.name()).isEqualTo("Bottle");
        assertThat(result.categoryId()).isEqualTo(1L);
        assertThat(result.categoryCode()).isEqualTo("PL");
        assertThat(result.categoryName()).isEqualTo("Plastic");
        assertThat(result.disposalTypeId()).isEqualTo(3L);
        assertThat(result.disposalTypeCode()).isEqualTo("RECYCLABLE");
        assertThat(result.disposalTypeName()).isEqualTo("Recyclable Waste");
        assertThat(result.recyclable()).isEqualTo(Recyclable.CONDITIONAL);
        assertThat(result.statusNote()).isEqualTo("if clean");
        assertThat(result.caution()).isEqualTo("Use the clear PET bin.");
        assertThat(result.steps()).containsExactly(
                new GuideStepResponse(1, "Empty & rinse"), new GuideStepResponse(2, "Remove label"));
        assertThat(result.conditionChecks()).containsExactly(new ConditionCheckResponse(5L, "Empty & rinsed"));
    }

    @Test
    void getItemReturnsEmptyGuideListsWhenItemHasNone() {
        Category category = Category.builder().id(1L).code("PL").name("Plastic").build();
        DisposalType type = DisposalType.builder().id(3L).code("GENERAL").name("General Waste").build();
        given(itemRepository.findWithCategoryAndDisposalTypeById(10L)).willReturn(Optional.of(
                Item.builder().id(10L).category(category).disposalType(type).name("Toothbrush")
                        .recyclable(Recyclable.NOT_RECYCLABLE).build()));
        given(guideStepRepository.findAllByItemIdOrderByStepOrderAsc(10L)).willReturn(List.of());
        given(conditionCheckRepository.findAllByItemIdOrderBySortOrderAscIdAsc(10L)).willReturn(List.of());

        ItemDetailResponse result = itemService.getItem(10L);

        assertThat(result.steps()).isEmpty();
        assertThat(result.conditionChecks()).isEmpty();
    }

    @Test
    void getItemThrowsWhenItemMissing() {
        given(itemRepository.findWithCategoryAndDisposalTypeById(99L)).willReturn(Optional.empty());

        assertThatThrownBy(() -> itemService.getItem(99L))
                .isInstanceOfSatisfying(CustomException.class, e -> {
                    assertThat(e.getErrorCode()).isEqualTo(ErrorCode.ITEM_NOT_FOUND);
                    assertThat(e.getMessage()).isEqualTo("Item not found.");
                });
        verifyNoInteractions(guideStepRepository, conditionCheckRepository);
    }

    @Test
    void getItemsByCategoryMapsRepositoryResult() {
        Category category = Category.builder().id(1L).code("PL").name("Plastic").build();
        DisposalType type = DisposalType.builder().id(3L).code("RECYCLABLE").name("Recyclable Waste").build();
        given(categoryRepository.existsById(1L)).willReturn(true);
        given(itemRepository.findAllByCategoryIdOrderByName(1L)).willReturn(List.of(
                Item.builder().id(10L).category(category).disposalType(type).name("Bottle").build(),
                Item.builder().id(11L).category(category).disposalType(type).name("Cup").build()));

        List<ItemSummaryResponse> result = itemService.getItemsByCategory(1L);

        assertThat(result).extracting(ItemSummaryResponse::name).containsExactly("Bottle", "Cup");
        assertThat(result).extracting(ItemSummaryResponse::itemId).containsExactly(10L, 11L);
        assertThat(result.get(0).categoryId()).isEqualTo(1L);
        assertThat(result.get(0).categoryCode()).isEqualTo("PL");
        assertThat(result.get(0).categoryName()).isEqualTo("Plastic");
        assertThat(result.get(0).disposalTypeId()).isEqualTo(3L);
    }

    @Test
    void getItemsByCategoryThrowsWhenCategoryMissing() {
        given(categoryRepository.existsById(99L)).willReturn(false);

        assertThatThrownBy(() -> itemService.getItemsByCategory(99L))
                .isInstanceOfSatisfying(CustomException.class, e -> {
                    assertThat(e.getErrorCode()).isEqualTo(ErrorCode.CATEGORY_NOT_FOUND);
                    assertThat(e.getMessage()).isEqualTo("Category not found.");
                });
        verifyNoInteractions(itemRepository);
    }

    @Test
    void getItemsByCategoryReturnsEmptyListWhenNoItems() {
        given(categoryRepository.existsById(1L)).willReturn(true);
        given(itemRepository.findAllByCategoryIdOrderByName(1L)).willReturn(List.of());

        assertThat(itemService.getItemsByCategory(1L)).isEmpty();
    }

    @Test
    void searchNormalizesQueryForRepositoryAndKeepsTrimmedQueryInResponse() {
        ItemSearchRow row = searchRow(3L, "PET Bottle", "plastic bottle");
        given(itemRepository.search("plastic bottle", "plastic bottle%", 20)).willReturn(List.of(row));

        SearchResponse result = itemService.search("  Plastic   Bottle ", 20);

        assertThat(result.query()).isEqualTo("Plastic   Bottle");
        assertThat(result.totalCount()).isEqualTo(1);
        assertThat(result.items()).containsExactly(
                new SearchItemResponse(3L, "PET Bottle", 1L, "PL", "Plastic", "plastic bottle"));
    }

    @Test
    void searchEscapesLikeWildcardsInPrefix() {
        given(itemRepository.search("100%_off\\", "100\\%\\_off\\\\%", 20)).willReturn(List.of());

        assertThat(itemService.search("100%_off\\", 20).items()).isEmpty();
    }

    @ParameterizedTest
    @NullSource
    @ValueSource(strings = {"", "   "})
    void searchRejectsMissingOrBlankQuery(String query) {
        assertThatThrownBy(() -> itemService.search(query, 20))
                .isInstanceOf(CustomException.class)
                .extracting(e -> ((CustomException) e).getErrorCode())
                .isEqualTo(ErrorCode.SEARCH_QUERY_REQUIRED);
        verifyNoInteractions(itemRepository);
    }

    @Test
    void searchRejectsQueryOverFiftyCharactersAfterTrim() {
        assertThatThrownBy(() -> itemService.search("a".repeat(51), 20))
                .isInstanceOf(CustomException.class)
                .extracting(e -> ((CustomException) e).getErrorCode())
                .isEqualTo(ErrorCode.INVALID_INPUT);
        verifyNoInteractions(itemRepository);
    }

    private static ItemSearchRow searchRow(Long itemId, String name, String matchedKeyword) {
        return new ItemSearchRow() {
            public Long getItemId() { return itemId; }
            public String getName() { return name; }
            public Long getCategoryId() { return 1L; }
            public String getCategoryCode() { return "PL"; }
            public String getCategoryName() { return "Plastic"; }
            public String getMatchedKeyword() { return matchedKeyword; }
        };
    }
}
