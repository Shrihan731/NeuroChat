from core.retriever import retrieve_with_sources

positive = retrieve_with_sources("What are the academic regulations at VIT?", top_k=5)
negative = retrieve_with_sources("What is the recipe for making pizza?", top_k=5)
print(f"Positive query results: {len(positive)}")
for item in positive[:3]:
    print(f"score={item['score']:.4f} source={item['source']} chunk={item['chunk_id']}")
print(f"Unrelated query results: {len(negative)}")
assert positive, "Expected relevant VIT records for the academic-regulations query"
assert not negative, "Expected unrelated pizza query to abstain; adjust threshold only after evaluation"
print("RETRIEVAL CHECK PASSED")
