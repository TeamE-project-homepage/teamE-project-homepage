package com.teame.bingo.domain.item.repository;

import java.util.List;

import com.teame.bingo.domain.item.entity.GuideStep;
import org.springframework.data.jpa.repository.JpaRepository;

public interface GuideStepRepository extends JpaRepository<GuideStep, Long> {

    List<GuideStep> findAllByItemIdOrderByStepOrderAsc(Long itemId);
}
