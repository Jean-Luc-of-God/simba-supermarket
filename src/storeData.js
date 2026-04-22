export const BRANCHES = [
  "Simba Supermarket Remera",
  "Simba Supermarket Kimironko",
  "Simba Supermarket Kacyiru",
  "Simba Supermarket Nyamirambo",
  "Simba Supermarket Gikondo",
  "Simba Supermarket Kanombe",
  "Simba Supermarket Kinyinya",
  "Simba Supermarket Kibagabaga",
  "Simba Supermarket Nyanza"
];

export const MOCK_BRANCH_INVENTORY = {};
BRANCHES.forEach(branch => {
  // Store a random stock between 0 and 20 for logic checks (some out of stock)
  MOCK_BRANCH_INVENTORY[branch] = {};
});

export const simulateGroqSearch = (query, products) => {
  const q = query.toLowerCase();
  
  if (q.includes('breakfast') || q.includes('morning')) {
    return {
      message: "Here are some great breakfast options I found for you!",
      results: products.filter(p => ['61006', '61001', '74003', '66010'].includes(p.id.toString()) || p.name.toLowerCase().includes('tea') || p.name.toLowerCase().includes('coffee') || p.name.toLowerCase().includes('milk'))
    };
  }

  if (q.includes('healthy') || q.includes('fresh')) {
    return {
      message: "Showing you fresh and healthy items from our inventory.",
      results: products.filter(p => p.name.toLowerCase().includes('honey') || p.name.toLowerCase().includes('olive') || p.category.includes('Food'))
    };
  }

  if (q.includes('cleaning') || q.includes('wash')) {
    return {
      message: "Here are top-rated cleaning supplies.",
      results: products.filter(p => p.category.includes('Cleaning') || p.category.includes('Sanitary'))
    };
  }

  const matches = products.filter(p => p.name.toLowerCase().includes(q) || p.category.toLowerCase().includes(q));
  
  if (matches.length > 0) {
    return {
      message: `I found ${matches.length} matches for "${query}".`,
      results: matches
    };
  } else {
    // Forgiving fallback to prevent "everything disappears" feeling
    return {
      message: `I couldn't find exactly "${query}", but here are some popular items you might like instead!`,
      results: products.slice(0, 8)
    };
  }
};
