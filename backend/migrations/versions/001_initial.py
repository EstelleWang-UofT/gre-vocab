"""initial

Revision ID: 001_initial
Revises:
Create Date: 2026-07-03

"""
from alembic import op
import sqlalchemy as sa


revision = "001_initial"
down_revision = None
branch_labels = None
depends_on = None


def upgrade():
    op.create_table(
        "users",
        sa.Column("id", sa.Integer(), nullable=False),
        sa.Column("username", sa.String(length=80), nullable=False),
        sa.Column("password_hash", sa.String(length=256), nullable=False),
        sa.PrimaryKeyConstraint("id"),
    )
    op.create_index(op.f("ix_users_username"), "users", ["username"], unique=True)

    op.create_table(
        "words",
        sa.Column("id", sa.Integer(), nullable=False),
        sa.Column("word", sa.String(length=120), nullable=False),
        sa.Column("pronunciation", sa.String(length=120), nullable=False),
        sa.Column("definition", sa.Text(), nullable=False),
        sa.Column("translation", sa.Text(), nullable=False),
        sa.Column("example_sentences", sa.JSON(), nullable=False),
        sa.PrimaryKeyConstraint("id"),
    )
    op.create_index(op.f("ix_words_word"), "words", ["word"], unique=True)

    op.create_table(
        "user_words",
        sa.Column("id", sa.Integer(), nullable=False),
        sa.Column("user_id", sa.Integer(), nullable=False),
        sa.Column("word_id", sa.Integer(), nullable=False),
        sa.Column("memorized", sa.Boolean(), nullable=False),
        sa.Column("liked", sa.Boolean(), nullable=False),
        sa.Column("memorized_at", sa.DateTime(timezone=True), nullable=True),
        sa.ForeignKeyConstraint(["user_id"], ["users.id"]),
        sa.ForeignKeyConstraint(["word_id"], ["words.id"]),
        sa.PrimaryKeyConstraint("id"),
        sa.UniqueConstraint("user_id", "word_id", name="uq_user_word"),
    )
    op.create_index("ix_user_words_user_memorized", "user_words", ["user_id", "memorized"], unique=False)
    op.create_index("ix_user_words_user_memorized_at", "user_words", ["user_id", "memorized_at"], unique=False)


def downgrade():
    op.drop_index("ix_user_words_user_memorized_at", table_name="user_words")
    op.drop_index("ix_user_words_user_memorized", table_name="user_words")
    op.drop_table("user_words")
    op.drop_index(op.f("ix_words_word"), table_name="words")
    op.drop_table("words")
    op.drop_index(op.f("ix_users_username"), table_name="users")
    op.drop_table("users")
