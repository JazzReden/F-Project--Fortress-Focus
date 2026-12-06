package com.css.fort.Entity;

import jakarta.persistence.*;

/**
 * Everything a player can spend or earn: coins, diamonds, stone, wood and knowledge.
 * One row per user, owned by User. All changes go through the methods below,
 * so a balance can never go negative.
 */
@Entity
@Table(name = "materials")
public class Materials {

    public static final int STARTING_COINS = 1000;
    public static final int STARTING_DIAMONDS = 50;
    public static final int STARTING_STONE = 200;
    public static final int STARTING_WOOD = 200;
    public static final int STARTING_KNOWLEDGE = 200;

    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long materialsId;

    @Column(nullable = false)
    private int coins;

    @Column(nullable = false)
    private int diamonds;

    // Building material, shown as "Stone" on the build menu cards
    @Column(nullable = false)
    private int stone;

    // Building material, shown as "Wood" on the build menu cards
    @Column(nullable = false)
    private int wood;

    // Earned by studying and spent on buildings, shown as "Knowledge" in the header
    @Column(nullable = false)
    private int knowledge;

    // Optimistic locking: stops two simultaneous requests from double-spending a balance.
    @Version
    private long version;

    protected Materials() {}

    /** A new player's starting balances. */
    public static Materials starter() {
        Materials m = new Materials();
        m.coins = STARTING_COINS;
        m.diamonds = STARTING_DIAMONDS;
        m.stone = STARTING_STONE;
        m.wood = STARTING_WOOD;
        m.knowledge = STARTING_KNOWLEDGE;
        return m;
    }

    // ----- Getters (balances change only through the methods below) -----

    public Long getMaterialsId() { return materialsId; }
    public int getCoins() { return coins; }
    public int getDiamonds() { return diamonds; }
    public int getStone() { return stone; }
    public int getWood() { return wood; }
    public int getKnowledge() { return knowledge; }

    // ----- Coins -----

    public void addCoins(int amount) {
        requirePositive(amount);
        this.coins += amount;
    }

    public void spendCoins(int amount) {
        requirePositive(amount);
        if (coins < amount) throw new IllegalStateException("Not enough coins");
        this.coins -= amount;
    }

    // ----- Diamonds -----

    public void addDiamonds(int amount) {
        requirePositive(amount);
        this.diamonds += amount;
    }

    public void spendDiamonds(int amount) {
        requirePositive(amount);
        if (diamonds < amount) throw new IllegalStateException("Not enough diamonds");
        this.diamonds -= amount;
    }

    // ----- Stone -----

    public void addStone(int amount) {
        requirePositive(amount);
        this.stone += amount;
    }

    public void spendStone(int amount) {
        requirePositive(amount);
        if (stone < amount) throw new IllegalStateException("Not enough stone");
        this.stone -= amount;
    }

    // ----- Wood -----

    public void addWood(int amount) {
        requirePositive(amount);
        this.wood += amount;
    }

    public void spendWood(int amount) {
        requirePositive(amount);
        if (wood < amount) throw new IllegalStateException("Not enough wood");
        this.wood -= amount;
    }

    // ----- Knowledge -----

    public void addKnowledge(int amount) {
        requirePositive(amount);
        this.knowledge += amount;
    }

    public void spendKnowledge(int amount) {
        requirePositive(amount);
        if (knowledge < amount) throw new IllegalStateException("Not enough knowledge");
        this.knowledge -= amount;
    }

    // ----- Building, unlock and upgrade payments -----

    /** True if the player can pay every part of the cost (coins, knowledge, stones and woods). */
    public boolean canAffordBuilding(BuildCost cost) {
        return coins >= cost.getCoins()
                && knowledge >= cost.getKnowledge()
                && stone >= cost.getStones()
                && wood >= cost.getWoods();
    }

    /**
     * Pays a building, unlock or upgrade cost in coins, knowledge, stone and wood together.
     * Either everything is taken or nothing changes.
     */
    public void spendBuildCost(BuildCost cost) {
        if (coins < cost.getCoins()) throw new IllegalStateException("Not enough coins");
        if (knowledge < cost.getKnowledge()) throw new IllegalStateException("Not enough knowledge");
        if (stone < cost.getStones()) throw new IllegalStateException("Not enough stone");
        if (wood < cost.getWoods()) throw new IllegalStateException("Not enough wood");
        this.coins -= cost.getCoins();
        this.knowledge -= cost.getKnowledge();
        this.stone -= cost.getStones();
        this.wood -= cost.getWoods();
    }

    private static void requirePositive(int amount) {
        if (amount <= 0) {
            throw new IllegalArgumentException("Amount must be greater than zero");
        }
    }
}
