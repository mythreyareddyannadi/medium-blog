import { PrismaClient } from '@prisma/client/edge'
import { withAccelerate } from '@prisma/extension-accelerate'
import { Hono } from "hono";
import app from "..";
import { verify } from 'hono/jwt';
import { createBlogInput, updateBlogInput } from '@mythreyareddy/medium-blog-common';

export const blogRouter = new Hono<{
    Bindings: {
        DATABASE_URL: string
        PRISMA_ACCELERATE_URL?: string
        JWT_SECRET: string
    },
    Variables: {
        userId: string
    }
}>();

blogRouter.use("/*", async (c, next) => {
    const authHeader = c.req.header('Authorization');
    try {
        const user = await verify(authHeader || "", c.env.JWT_SECRET, 'HS256');
        if (user) {
            c.set("userId", user.id as string);
            await next();
        } else {
            return c.json({
                message: 'Unauthorized'
            })
        }
    } catch (e) {
        return c.json({
            message: 'Unauthorized'
        }, 403)
    }
})

blogRouter.post('/', async (c) => {
    const body = await c.req.json()
    const authorId = c.get("userId");

    const { success } = createBlogInput.safeParse(body);
    if (!success) {
        c.status(411);
        return c.json({
            message: 'Invalid input'
        })
    }

    const prisma = new PrismaClient({
        accelerateUrl: c.env.PRISMA_ACCELERATE_URL,
    }).$extends(withAccelerate())

    const blog = await prisma.blog.create({
        data: {
            title: body.title,
            content: body.content,
            authorId: Number(authorId),
        },
    })

    return c.json({
        id: blog.id
    })
})

blogRouter.put('/', async (c) => {
    const body = await c.req.json()

    const { success } = updateBlogInput.safeParse(body);
    if (!success) {
        c.status(411);
        return c.json({
            message: 'Invalid input'
        })
    }

    const prisma = new PrismaClient({
        accelerateUrl: c.env.PRISMA_ACCELERATE_URL,
    }).$extends(withAccelerate())

    const blog = await prisma.blog.update({
        where: {
            id: body.id,
        },
        data: {
            title: body.title,
            content: body.content,
        },
    })

    return c.json({
        id: blog.id
    })
})

//todo: add pagination
blogRouter.get('/bulk', async (c) => {
    const prisma = new PrismaClient({
        accelerateUrl: c.env.PRISMA_ACCELERATE_URL,
    }).$extends(withAccelerate())

    const blogs = await prisma.blog.findMany({
        select: {
            content: true,
            title: true,
            id: true,
            author: {
                select: {
                    name: true
                }
            }
        }
    });

    return c.json({
        blogs
    })
})

blogRouter.get('/:id', async (c) => {
    const id = c.req.param('id');

    const prisma = new PrismaClient({
        accelerateUrl: c.env.PRISMA_ACCELERATE_URL,
    }).$extends(withAccelerate())

    try {
        const blog = await prisma.blog.findFirst({
            where: {
                id: Number(id),
            }, 
            select: {
                content: true,
                title: true,
                id: true,
                author: {
                    select: {
                        name: true  
                    }
                }
            }  
        })

        return c.json({
            blog
        })
    } catch (e) {
        return c.json({
            message: 'blog not found'
        })
    }
})

