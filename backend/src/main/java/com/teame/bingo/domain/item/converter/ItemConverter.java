package com.teame.bingo.domain.item.converter;

import java.util.List;

import com.teame.bingo.domain.item.dto.CategoryResponse;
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
import com.teame.bingo.domain.item.repository.ItemSearchRow;

public final class ItemConverter {

    private ItemConverter() {
    }

    public static ItemDetailResponse toItemDetailResponse(
            Item item, List<GuideStep> steps, List<ConditionCheck> conditionChecks) {
        Category category = item.getCategory();
        DisposalType disposalType = item.getDisposalType();
        return new ItemDetailResponse(
                item.getId(),
                item.getName(),
                category.getId(),
                category.getCode(),
                category.getName(),
                disposalType.getId(),
                disposalType.getCode(),
                disposalType.getName(),
                item.getRecyclable(),
                item.getStatusNote(),
                item.getCaution(),
                steps.stream().map(ItemConverter::toGuideStepResponse).toList(),
                conditionChecks.stream().map(ItemConverter::toConditionCheckResponse).toList());
    }

    public static GuideStepResponse toGuideStepResponse(GuideStep step) {
        return new GuideStepResponse(step.getStepOrder(), step.getDescription());
    }

    public static ConditionCheckResponse toConditionCheckResponse(ConditionCheck check) {
        return new ConditionCheckResponse(check.getId(), check.getLabel());
    }

    public static CategoryResponse toCategoryResponse(Category category) {
        return new CategoryResponse(category.getId(), category.getCode(), category.getName());
    }

    public static ItemSummaryResponse toItemSummaryResponse(Item item) {
        Category category = item.getCategory();
        return new ItemSummaryResponse(
                item.getId(),
                item.getName(),
                category.getId(),
                category.getCode(),
                category.getName(),
                item.getDisposalType().getId());
    }

    public static SearchItemResponse toSearchItemResponse(ItemSearchRow row) {
        return new SearchItemResponse(
                row.getItemId(),
                row.getName(),
                row.getCategoryId(),
                row.getCategoryCode(),
                row.getCategoryName(),
                row.getMatchedKeyword());
    }

    public static SearchResponse toSearchResponse(String query, List<SearchItemResponse> items) {
        return new SearchResponse(query, items.size(), items);
    }
}
