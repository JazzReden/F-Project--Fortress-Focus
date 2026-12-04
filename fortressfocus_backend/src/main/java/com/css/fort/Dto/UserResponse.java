package com.css.fort.Dto;

import com.css.fort.Entity.Materials;
import com.css.fort.Entity.Role;
import com.css.fort.Entity.User;

/**
 * What the API returns for a signed-in or newly created user. It matches what the frontend's
 * authApi.js mapUser() reads: userId, username, email and a nested materials object.
 * The password hash is never part of it.
 */
public record UserResponse(Long userId, String username, String email, Role role, long xp, MaterialsResponse materials) {

    /** The player's balances; the header shows knowledge, the build menu uses the rest. */
    public record MaterialsResponse(int coins, int diamonds, int stone, int wood, int knowledge) {
        public static MaterialsResponse from(Materials m) {
            return new MaterialsResponse(m.getCoins(), m.getDiamonds(), m.getStone(), m.getWood(), m.getKnowledge());
        }
    }

    /** Copies the public fields of a User (and its Materials) into a response. */
    public static UserResponse from(User user) {
        Materials m = user.getMaterials();
        return new UserResponse(
                user.getUserId(),
                user.getUsername(),
                user.getEmail(),
                user.getRole(),
                user.getXp(),
                MaterialsResponse.from(m));
    }
}
