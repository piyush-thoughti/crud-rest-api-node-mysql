
import { validationResult } from "express-validator";
import { logger } from '../logger/index.js';
import Post from '../models/Post.js';
import User from '../models/User.js';
import sequelize from '../db/db.js';
import {Op} from 'sequelize';
const PostController = {

    // end point for creating new post
    newPost: async (req, res) => {

        // checking if there any error like short password or wrong email
        const errors = validationResult(req);
        if (!errors.isEmpty()) {
            return res.status(400).json({ success: false, message: "Please fill all the required details correctly !", errors: errors.array() });
        }

        try {
            // Validate required fields exist
            if (!req.body.title || !req.body.description || !req.body.user_id) {
                return res.status(400).json({ 
                    success: false, 
                    message: "Missing required fields: title, description, and user_id are required.", 
                    error: [] 
                });
            }

            // Validate data types
            if (typeof req.body.title !== 'string' || typeof req.body.description !== 'string') {
                return res.status(400).json({ 
                    success: false, 
                    message: "Invalid data type: title and description must be strings.", 
                    error: [] 
                });
            }

            const title = req.body.title.trim();
            const description = req.body.description.trim();
            const userId = parseInt(req.body.user_id, 10);

            // Validate userId is a valid number
            if (isNaN(userId) || userId <= 0) {
                return res.status(400).json({ 
                    success: false, 
                    message: "Invalid user_id: must be a positive integer.", 
                    error: [] 
                });
            }

            // Validate title length
            if (title.length === 0 || title.length > 255) {
                return res.status(400).json({ 
                    success: false, 
                    message: "Title must be between 1 and 255 characters.", 
                    error: [] 
                });
            }

            // Validate description length
            if (description.length === 0 || description.length > 5000) {
                return res.status(400).json({ 
                    success: false, 
                    message: "Description must be between 1 and 5000 characters.", 
                    error: [] 
                });
            }

            console.log(`Input `,title, descriptipn, userId);

            // Sanitize inputs - remove potential XSS characters
            const sanitizedTitle = title.replace(/[<>]/g, '');
            const sanitizedDescription = description.replace(/[<>]/g, '');
 
            // Check if the user exists
            const user = await User.findByPk(userId);
            if (!user) {
                return res.status(404).json({ success: false, message: "User not found.", error: [] });
            }

            
            // Check if the post exists with the same title
            const same_post = await Post.findOne({
                where: {
                    title: sequelize.where(sequelize.fn('LOWER', sequelize.col('title')), sequelize.fn('LOWER', sanitizedTitle)), // title is case insensitive
                    user_id: userId
                }
            });
            
            if (same_post) {
                // user can not create a post with same title
                return res.status(409).json({ success: false, message: "One or more posts exist with the same title.", error: [] });
            }


            // Create the post
            const newPost = await Post.create({
                title: sanitizedTitle, 
                description: sanitizedDescription,
                user_id: userId
            });

            // Respond with the created post
            return res.status(201).json({ success: true, message: "Post created!", post_id: newPost.id });

        } catch (error) {
            logger.error(JSON.stringify({ file: "post_controller/newPost", error: error, message: "An error occurred while creating the post" }));
            return res.status(500).json({ success: false, message: "Internal server error", long_message: error.message });
        }
    },

    // end point for post edit
    updatePost: async (req, res) => {
        // checking if there any error like short password or wrong email
        const errors = validationResult(req);
        if (!errors.isEmpty()) {
            return res.status(400).json({ success: false, message: "Please fill all the required details correctly !", errors: errors.array() });
        }

        console.log(`Input `,req.body, process.env.JWT_SECRET);
        try {
            // Validate postId from params
            const postId = parseInt(req.params.post_id, 10);
            if (isNaN(postId) || postId <= 0) {
                return res.status(400).json({ 
                    success: false, 
                    message: "Invalid post_id: must be a positive integer.", 
                    error: [] 
                });
            }

            // Validate required fields exist
            if (!req.body.title || !req.body.description || !req.body.user_id) {
                return res.status(400).json({ 
                    success: false, 
                    message: "Missing required fields: title, description, and user_id are required.", 
                    error: [] 
                });
            }

            // Validate data types
            if (typeof req.body.title !== 'string' || typeof req.body.description !== 'string') {
                return res.status(400).json({ 
                    success: false, 
                    message: "Invalid data type: title and description must be strings.", 
                    error: [] 
                });
            }

            const title = req.body.title.trim();
            const description = req.body.description.trim();
            const userId = parseInt(req.body.user_id, 10);

            // Validate userId is a valid number
            if (isNaN(userId) || userId <= 0) {
                return res.status(400).json({ 
                    success: false, 
                    message: "Invalid user_id: must be a positive integer.", 
                    error: [] 
                });
            }

            // Validate title length
            if (title.length === 0 || title.length > 255) {
                return res.status(400).json({ 
                    success: false, 
                    message: "Title must be between 1 and 255 characters.", 
                    error: [] 
                });
            }

            // Validate description length
            if (description.length === 0 || description.length > 5000) {
                return res.status(400).json({ 
                    success: false, 
                    message: "Description must be between 1 and 5000 characters.", 
                    error: [] 
                });
            }

            // Sanitize inputs - remove potential XSS characters
            const sanitizedTitle = title.replace(/[<>]/g, '');
            const sanitizedDescription = description.replace(/[<>]/g, '');

            // Check if the post exists
            const post = await Post.findByPk(postId);
            if (!post) {
                return res.status(404).json({ success: false, message: "Post not found.", error: [] });
            }

            // Check authorization - user must own the post
            if (post.user_id !== userId) {
                return res.status(403).json({ success: false, message: "You do not have access to update this post.", error: [] });
            }

            // Check if the post exists with the same title
            const same_post = await Post.findOne({
                where: {
                    title: sequelize.where(sequelize.fn('LOWER', sequelize.col('title')), sequelize.fn('LOWER', sanitizedTitle)), // title is case insensitive
                    user_id: userId,
                    id: { [Op.ne]: postId } 
                }
            });
            
            if (same_post) {
                // user can not create a post with same title
                return res.status(409).json({ success: false, message: "One or more posts exist with the same title.", error: [] });
            }

            // update title and description
            await post.update({ title: sanitizedTitle, description: sanitizedDescription });

            // Post updated successfully
            return res.status(200).json({ success: true, message: "Post updated!", post: post });

        } catch (error) {
            logger.error(JSON.stringify({ file: "post_controller/updatePost", error: error, message: "An error occurred while updating the post" }));
            return res.status(500).json({ success: false, message: "Internal server error", long_message: error.message });
        }
    },

    // end point for delete post
    deletePost: async (req, res) => {

        // checking if there any error like short password or wrong email
        const errors = validationResult(req);
        if (!errors.isEmpty()) {
            return res.status(400).json({ success: false, message: "Please fill all the required details correctly !", errors: errors.array() });
        }

        try {
            // Validate postId from params
            const postId = parseInt(req.params.post_id, 10);
            if (isNaN(postId) || postId <= 0) {
                return res.status(400).json({ 
                    success: false, 
                    message: "Invalid post_id: must be a positive integer.", 
                    error: [] 
                });
            }

            // Validate user_id if provided for authorization
            if (req.body.user_id) {
                const userId = parseInt(req.body.user_id, 10);
                if (isNaN(userId) || userId <= 0) {
                    return res.status(400).json({ 
                        success: false, 
                        message: "Invalid user_id: must be a positive integer.", 
                        error: [] 
                    });
                }

                // Check if post exists and user owns it
                const post = await Post.findByPk(postId);
                if (!post) {
                    return res.status(404).json({ success: false, message: "Post not found.", error: [] });
                }

                // Check authorization - user must own the post
                if (post.user_id !== userId) {
                    return res.status(403).json({ success: false, message: "You do not have access to delete this post.", error: [] });
                }
            }
           
            // Deleting post
            const deletedRowCount = await Post.destroy({ where: { id: postId } });
            if (deletedRowCount === 0) {
                return res.status(404).json({ success: false, message: "Post not found.", error: [] });
            }

            return res.status(200).json({ success: true, message: "Post deleted successfully", post_id: postId, error: [] });

        } catch (error) {
            logger.error(JSON.stringify({ file: "post_controller/deletePost", error: error, message: "An error occurred while deleting the post" }));

            return res.status(500).json({ success: false, message: "Internal server error" })
        }

    },

    // end point for getting Single post
    fetchPost: async (req, res) => {
        try {
            // Validate postId from params
            const postId = parseInt(req.params.post_id, 10);
            if (isNaN(postId) || postId <= 0) {
                return res.status(400).json({ 
                    success: false, 
                    message: "Invalid post_id: must be a positive integer.", 
                    error: [] 
                });
            }

            const post = await Post.findOne({
                where: {
                    id: postId,
                },
                attributes: ['id', 'title', 'description', 'created_at'], 
                include: [{ model: User, attributes: ['id', 'name', 'email', 'created_at'] }] // fetching user also with post 
            });

            if (!post) {
                return res.status(404).json({ success: false, message: "Post not found.", error: [] });
            }

            return res.status(200).json({ success: true, message: "Post data fetched successfully.", data: post, error: [] });

        } catch (error) {
            logger.error(JSON.stringify({ file: "post_controller/fetchPost", error: error, message: "An error occurred while fetching the post" }));

            return res.status(500).json({ success: false, message: "Internal server error" })
        }
    },

    // endpoint to fetch all post
    fetchAllPost: async (req, res) => {
        try {
            // Validate pagination parameters if provided
            let page = 1;
            let limit = 10;

            if (req.query.page) {
                page = parseInt(req.query.page, 10);
                if (isNaN(page) || page < 1) {
                    return res.status(400).json({ 
                        success: false, 
                        message: "Invalid page parameter: must be a positive integer.", 
                        error: [] 
                    });
                }
            }

            if (req.query.limit) {
                limit = parseInt(req.query.limit, 10);
                if (isNaN(limit) || limit < 1 || limit > 100) {
                    return res.status(400).json({ 
                        success: false, 
                        message: "Invalid limit parameter: must be between 1 and 100.", 
                        error: [] 
                    });
                }
            }

            const offset = (page - 1) * limit;

            // Fetch posts with pagination
            const { count, rows: posts } = await Post.findAndCountAll({
                attributes: ['id', 'title', 'description', 'created_at'], 
                include: [{ model: User, attributes: ['id', 'name', 'email', 'created_at'] }], // fetching user also with post 
                limit: limit,
                offset: offset,
                order: [['created_at', 'DESC']]
            });

            const totalPages = Math.ceil(count / limit);

            return res.status(200).json({ 
                success: true, 
                message: "Posts data fetched successfully.", 
                data: posts, 
                pagination: {
                    total: count,
                    page: page,
                    limit: limit,
                    totalPages: totalPages
                },
                error: [] 
            });

        } catch (error) {
            logger.error(JSON.stringify({ file: "post_controller/fetchAllPost", error: error, message: "An error occurred while fetching posts" }));

            return res.status(500).json({ success: false, message: "Internal server error" })
        }
    },
    
};


export default PostController;