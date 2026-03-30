import { signinInput, signupInput } from '@mythreyareddy/medium-blog-common';
import { PrismaClient } from '@prisma/client/edge'
import { withAccelerate } from '@prisma/extension-accelerate'
import { Hono } from 'hono'
import { decode, sign, verify } from 'hono/jwt'


export const userRouter = new Hono<{
    Bindings: {
        DATABASE_URL: string
        PRISMA_ACCELERATE_URL?: string
        JWT_SECRET: string
    }
}>();

userRouter.post('/signup', async (c) => {
  const body = await c.req.json()

    const { success } = signupInput.safeParse(body);
    if(!success) {
        c.status(411);
        return c.json({
            message: 'Invalid input'
        })
    }

  const prisma = new PrismaClient({
    accelerateUrl: c.env.PRISMA_ACCELERATE_URL,
  }).$extends(withAccelerate())

  try {
    const user = await prisma.user.create({
      data: {
        username: body.username,
        password: body.password,
        name: body.name,
      },
    })
    
    const jwt = await sign({
      id: user.id,
    }, c.env.JWT_SECRET);

    return c.text(jwt);
  } catch (e) {
    return c.text('invalid!');
  }
})

userRouter.post('/signin', async (c) => {
  const body = await c.req.json()

  const { success } = signinInput.safeParse(body);
    if(!success) {
        c.status(411);
        return c.json({
            message: 'Invalid input'
        })
    }

  const prisma = new PrismaClient({
    accelerateUrl: c.env.PRISMA_ACCELERATE_URL,
  }).$extends(withAccelerate())
  
  try {
    const user = await prisma.user.findFirst({
      where: {
        username: body.username,
        password: body.password,
      },
    })

    if(!user) {
      return c.json({
        message: 'Invalid credentials'
      })
    }  
    
    const jwt = await sign({
      id: user.id,
    }, c.env.JWT_SECRET);

    return c.text(jwt);
  } catch (e) {
    return c.text('invalid!');
  }
})