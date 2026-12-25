class ConversationMemory:
    def __init__(self, max_turns=6):
        self.history = []
        self.max_turns = max_turns

    def add(self, role, content):
        self.history.append({
            "role": role,
            "content": content.strip()
        })

        # Keep only last N full turns (user + assistant pairs)
        if len(self.history) > self.max_turns * 2:
            self.history = self.history[-self.max_turns * 2:]

    def get(self):
        return self.history

    def clear(self):
        self.history = []

    def last_user_query(self):
        for message in reversed(self.history):
            if message["role"] == "user":
                return message["content"]
        return None