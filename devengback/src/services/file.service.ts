import { v4 as uuidv4 } from 'uuid';
import File, { IFile } from '../models/File';
import sequelize from '../config/database';
import { QueryTypes } from 'sequelize';

export interface UserFileRow {
    id: string;
    originalName: string;
    uniqueName: string;
    createdAt: Date;
    messageId: string;
    sessionId: string;
    sessionTitle: string;
}

export interface CreateFileData {
    messageId: string;
    originalName: string;
    uniqueName: string;
}

class FileService {

    /**
     * Create a new file record
     */
    async createFile(fileData: CreateFileData): Promise<IFile> {
        try {
            const uniqueName = fileData.uniqueName;

            const file = await File.create({
                messageId: fileData.messageId,
                originalName: fileData.originalName,
                uniqueName
            });

            return file.toJSON() as IFile;
        } catch (error) {
            throw new Error(`Failed to create file: ${error instanceof Error ? error.message : 'Unknown error'}`);
        }
    }

    /**
     * Get all files for a specific message
     */
    async getFilesByMessageId(messageId: string): Promise<IFile[]> {
        try {
            const files = await File.findAll({
                where: { messageId },
                order: [['createdAt', 'ASC']]
            });

            return files.map(file => file.toJSON() as IFile);
        } catch (error) {
            throw new Error(`Failed to get files by message ID: ${error instanceof Error ? error.message : 'Unknown error'}`);
        }
    }

    /**
     * Get every file the user has ever attached across all their chat sessions.
     * Joins files → messages → chat_sessions and filters by user_id, returning
     * one row per file with the parent session's title for grouping in the UI.
     */
    async getFilesByUserId(userId: string): Promise<UserFileRow[]> {
        try {
            const rows = await sequelize.query<UserFileRow>(
                `SELECT
                    f.id            AS "id",
                    f.original_name AS "originalName",
                    f.unique_name   AS "uniqueName",
                    f.created_at    AS "createdAt",
                    f.message_id    AS "messageId",
                    m.session_id    AS "sessionId",
                    s.title         AS "sessionTitle"
                 FROM files f
                 INNER JOIN messages m       ON m.id = f.message_id
                 INNER JOIN chat_sessions s  ON s.id = m.session_id
                 WHERE s.user_id = :userId
                 ORDER BY f.created_at DESC`,
                {
                    replacements: { userId },
                    type: QueryTypes.SELECT,
                }
            );
            return rows;
        } catch (error) {
            throw new Error(`Failed to list user files: ${error instanceof Error ? error.message : 'Unknown error'}`);
        }
    }

    /**
     * Bulk create files for a message
     */
    async bulkCreateFiles(filesData: CreateFileData[], messageId: string): Promise<IFile[]> {
        try {
            const filesToCreate = filesData.map(fileData => ({
                messageId,
                originalName: fileData.originalName,
                uniqueName: fileData.uniqueName
            }));

            const files = await File.bulkCreate(filesToCreate, {
                returning: true
            });

            return files.map(file => file.toJSON() as IFile);
        } catch (error) {
            throw new Error(`Failed to bulk create files: ${error instanceof Error ? error.message : 'Unknown error'}`);
        }
    }
}

export default new FileService();