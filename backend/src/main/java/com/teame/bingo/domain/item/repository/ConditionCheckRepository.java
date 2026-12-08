package com.teame.bingo.domain.item.repository;

import java.util.List;

import com.teame.bingo.domain.item.entity.ConditionCheck;
import org.springframework.data.jpa.repository.JpaRepository;

public interface ConditionCheckRepository extends JpaRepository<ConditionCheck, Long> {

    List<ConditionCheck> findAllByItemIdOrderBySortOrderAscIdAsc(Long itemId);
}
