from core.engine import LLMEngine
from core.retriever import retrieve
from core.memory import ConversationMemory
from config import SYSTEM_TEMPLATE

def is_greeting(text):
    greetings = ["hi", "hello", "hey", "good morning", "good evening"]
    return text.lower().strip() in greetings

def main():
    print("\nVIT Academic Assistant (Intelligent Terminal Mode)")
    print("Type 'exit' to quit.\n")

    engine = LLMEngine()
    memory = ConversationMemory(max_turns=3)
    cache = {}

    while True:
        user_query = input("You: ").strip()

        if user_query.lower() == "exit":
            print("Goodbye.")
            break

        # Handle greetings naturally
        if is_greeting(user_query):
            print("\nAssistant: Hello! How can I help you regarding VIT academics today?\n")
            continue

        if user_query in cache:
            print("\nAssistant:", cache[user_query], "\n")
            continue

        # -------- RETRIEVAL LAYER --------
        try:
            retrieved_docs = retrieve(user_query)[:3]
        except Exception as e:
            print("\nAssistant: Retrieval is unavailable right now.")
            print("Reason:", e)
            print("Tip: check internet/DNS once, then run again.\n")
            continue

        # If retrieval weak, try last topic context
        if not retrieved_docs:
            last_topic = memory.last_user_query()
            if last_topic:
                try:
                    retrieved_docs = retrieve(last_topic)
                except Exception as e:
                    print("\nAssistant: Retrieval is unavailable right now.")
                    print("Reason:", e)
                    print("Tip: check internet/DNS once, then run again.\n")
                    continue

        if not retrieved_docs:
            print("\nAssistant: Information not available in official VIT records.\n")
            continue

        # Combine retrieved chunks
        context = "\n\n".join(retrieved_docs[:3])

        # Build system prompt
        system_prompt = SYSTEM_TEMPLATE.format(context=context)

        try:
            response = engine.generate(
                system_prompt,
                memory.get(),
                user_query
            )
        except Exception as e:
            print("Error:", e)
            continue

        print("\nAssistant:", response, "\n")
        cache[user_query] = response

        # Update memory AFTER response
        memory.add("user", user_query)
        memory.add("assistant", response)


if __name__ == "__main__":
    main()