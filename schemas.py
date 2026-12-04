from pydantic import BaseModel, Field
from typing import Optional


class User(BaseModel):
    email: str
    password: str


class MovieBase(BaseModel):
    title:    str   = Field(min_length=3, max_length=50)
    overview: str   = Field(min_length=10, max_length=500)
    year:     int   = Field(ge=1900, le=2100)
    rating:   float = Field(ge=0, le=10)
    category: str   = Field(min_length=3, max_length=50)


class MovieCreate(MovieBase):
    pass


class MovieUpdate(MovieBase):
    pass


class MovieResponse(MovieBase):
    id: int

    model_config = {"from_attributes": True}

