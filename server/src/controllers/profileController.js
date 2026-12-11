import { getModelCollections } from "../models/index.js";
import {
  createChildProfileInvitation,
  redeemLinkInvitation,
} from "../services/linkService.js";
import {
  getChildProfile,
  getOwnChildProfile,
  listChildProfiles,
  serializeChildProfile,
  updateChildProfile,
} from "../services/profileService.js";

export function createProfileController(database) {
  return {
    async createChildProfile(request, response, next) {
      try {
        const collections = getModelCollections(database);
        const result = await createChildProfileInvitation({
          users: database.users,
          ...collections,
          guardianId: request.user.id,
          nickname: request.body?.nickname,
        });

        return response.status(201).json({
          status: "ok",
          profile: serializeChildProfile(result.profile),
          invitation: {
            code: result.code,
            expiresAt: result.expiresAt,
          },
        });
      } catch (error) {
        return next(error);
      }
    },

    async redeemLink(request, response, next) {
      try {
        const collections = getModelCollections(database);
        const result = await redeemLinkInvitation({
          users: database.users,
          ...collections,
          childUserId: request.user.id,
          code: request.body?.code,
        });

        return response.status(200).json({
          status: "ok",
          profile: serializeChildProfile(result.profile),
        });
      } catch (error) {
        return next(error);
      }
    },

    async listChildProfiles(request, response, next) {
      try {
        const collections = getModelCollections(database);
        const profiles = await listChildProfiles({
          ...collections,
          guardianId: request.user.id,
        });

        return response.status(200).json({
          status: "ok",
          profiles: profiles.map(serializeChildProfile),
        });
      } catch (error) {
        return next(error);
      }
    },

    async getChildProfile(request, response, next) {
      try {
        const collections = getModelCollections(database);
        const profile = await getChildProfile({
          ...collections,
          requesterId: request.user.id,
          requesterRole: request.user.role,
          profileId: request.params.id,
        });

        return response.status(200).json({
          status: "ok",
          profile: serializeChildProfile(profile),
        });
      } catch (error) {
        return next(error);
      }
    },

    async getOwnChildProfile(request, response, next) {
      try {
        const collections = getModelCollections(database);
        const profile = await getOwnChildProfile({
          ...collections,
          childUserId: request.user.id,
        });

        return response.status(200).json({
          status: "ok",
          profile: serializeChildProfile(profile),
        });
      } catch (error) {
        return next(error);
      }
    },

    async updateChildProfile(request, response, next) {
      try {
        const collections = getModelCollections(database);
        const profile = await updateChildProfile({
          ...collections,
          guardianId: request.user.id,
          profileId: request.params.id,
          nickname: request.body?.nickname,
        });

        return response.status(200).json({
          status: "ok",
          profile: serializeChildProfile(profile),
        });
      } catch (error) {
        return next(error);
      }
    },
  };
}
