CREATE TABLE tasks (
    id integer GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
    title text NOT NULL CHECK (title ~ '[^[:space:]]'),
    description text,
    status text NOT NULL DEFAULT 'new' CHECK (status IN ('new', 'in_progress', 'done')),
    created_at timestamptz NOT NULL DEFAULT now()
);
