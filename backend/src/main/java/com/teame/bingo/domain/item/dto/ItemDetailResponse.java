package com.teame.bingo.domain.item.dto;

import java.util.List;

import com.teame.bingo.domain.item.enums.Recyclable;

public record ItemDetailResponse(
        Long itemId,
        String name,
        Long categoryId,
        String categoryCode,
        String categoryName,
        Long disposalTypeId,
        String disposalTypeCode,
        String disposalTypeName,
        Recyclable recyclable,
        String statusNote,
        String caution,
        List<GuideStepResponse> steps,
        List<ConditionCheckResponse> conditionChecks) {
}
