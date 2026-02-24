"use server";

import { wrapDatabaseOperation } from "@/lib/database/error-handler";
import { prisma } from "@/lib/prisma";

// ============================================
// USER ACTIONS
// ============================================

/**
 * Fetches a user by their Clerk user ID
 *
 * @param clerkUserId - The Clerk authentication ID
 * @returns User record or null if not found
 */
export async function getUserByClerkId(clerkUserId: string) {
  return wrapDatabaseOperation(async () => {
    return await prisma.user.findUnique({
      where: { clerkUserId },
    });
  }, "fetch user by Clerk ID");
}

/**
 * Creates a user if they don't exist, or returns the existing user
 * Updates the timestamp when user already exists (tracks last activity)
 *
 * Note: Uses findUnique + create pattern instead of upsert to avoid transactions
 * (MongoDB Atlas free tier M0 doesn't support transactions)
 *
 * @param clerkUserId - The Clerk authentication ID
 * @returns User record (either created or existing)
 */
export async function upsertUserFromClerk(clerkUserId: string) {
  return wrapDatabaseOperation(async () => {
    try {
      // Try create first
      return await prisma.user.create({
        data: { clerkUserId },
      });
    } catch (error: any) {
      // If duplicate → fetch existing user instead
      if (error.code === "P2002") {
        return await prisma.user.update({
          where: { clerkUserId },
          data: { updatedAt: new Date() },
        });
      }

      throw error;
    }
  }, "upsert user");
}

