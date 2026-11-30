package com.css.fort.Entity;

import jakarta.persistence.Column;
import jakarta.persistence.Embeddable;

/**
 * What a building costs. The field names match the frontend's cost object exactly
 * ({ coins, knowledge, stones, woods }), so it serializes straight into
 * building.cost. A cost of 0 means the building does not need that material
 * (the frontend hides zero costs).
 *
 * Embedded in BuildingDefinition (columns cost_coins, cost_knowledge, ...).
 * Also used for upgrade prices, see BuildingDefinition.getUpgradeCostFrom.
 */
@Embeddable
public class BuildCost {

    @Column(name = "cost_coins", nullable = false)
    private int coins;

    @Column(name = "cost_knowledge", nullable = false)
    private int knowledge;

    @Column(name = "cost_stones", nullable = false)
    private int stones;

    @Column(name = "cost_woods", nullable = false)
    private int woods;

    protected BuildCost() {}

    public BuildCost(int coins, int knowledge, int stones, int woods) {
        if (coins < 0 || knowledge < 0 || stones < 0 || woods < 0) {
            throw new IllegalArgumentException("Cost cannot be negative");
        }
        this.coins = coins;
        this.knowledge = knowledge;
        this.stones = stones;
        this.woods = woods;
    }

    public static BuildCost free() {
        return new BuildCost(0, 0, 0, 0);
    }

    public int getCoins() { return coins; }
    public int getKnowledge() { return knowledge; }
    public int getStones() { return stones; }
    public int getWoods() { return woods; }

    /** A new cost scaled by a factor (used for level-based upgrade prices). */
    public BuildCost times(int factor) {
        if (factor < 0) {
            throw new IllegalArgumentException("Factor cannot be negative");
        }
        return new BuildCost(coins * factor, knowledge * factor, stones * factor, woods * factor);
    }
}
