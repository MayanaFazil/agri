import { User, Interaction } from '../App';

// Simulate PostgreSQL database with localStorage
export class DatabaseService {
  
  static async createUser(user: User): Promise<void> {
    const users = this.getUsers();
    const existingIndex = users.findIndex(u => u.id === user.id);
    
    if (existingIndex >= 0) {
      users[existingIndex] = user;
    } else {
      users.push(user);
    }
    
    localStorage.setItem('users', JSON.stringify(users));
  }

  static async getUser(userId: string): Promise<User | null> {
    const users = this.getUsers();
    return users.find(u => u.id === userId) || null;
  }

  static async saveInteraction(interaction: Interaction): Promise<void> {
    const interactions = this.getInteractions();
    interactions.push(interaction);
    localStorage.setItem('interactions', JSON.stringify(interactions));

    // Update semantic search embeddings (simulated)
    await this.updateSemanticIndex(interaction);
  }

  static async getUserInteractions(userId: string): Promise<Interaction[]> {
    const interactions = this.getInteractions();
    return interactions.filter(i => i.userId === userId).sort((a, b) => 
      new Date(a.timestamp).getTime() - new Date(b.timestamp).getTime()
    );
  }

  static async findSimilarInteractions(query: string, userId: string, limit: number = 3): Promise<Interaction[]> {
    const userInteractions = await this.getUserInteractions(userId);
    
    // Simple similarity search based on keywords
    const queryWords = query.toLowerCase().split(' ');
    
    const scored = userInteractions.map(interaction => {
      const interactionWords = (interaction.query + ' ' + interaction.response).toLowerCase().split(' ');
      const commonWords = queryWords.filter(word => interactionWords.includes(word));
      const score = commonWords.length / queryWords.length;
      
      return { interaction, score };
    });

    return scored
      .filter(item => item.score > 0.2)
      .sort((a, b) => b.score - a.score)
      .slice(0, limit)
      .map(item => item.interaction);
  }

  private static getUsers(): User[] {
    const users = localStorage.getItem('users');
    return users ? JSON.parse(users) : [];
  }

  private static getInteractions(): Interaction[] {
    const interactions = localStorage.getItem('interactions');
    return interactions ? JSON.parse(interactions) : [];
  }

  private static async updateSemanticIndex(interaction: Interaction): Promise<void> {
    // In a real implementation, this would create embeddings and store in vector DB
    // For now, we'll simulate this with simple keyword indexing
    const keywords = this.extractKeywords(interaction.query + ' ' + interaction.response);
    const semanticIndex = this.getSemanticIndex();
    
    keywords.forEach(keyword => {
      if (!semanticIndex[keyword]) {
        semanticIndex[keyword] = [];
      }
      if (!semanticIndex[keyword].includes(interaction.id)) {
        semanticIndex[keyword].push(interaction.id);
      }
    });

    localStorage.setItem('semanticIndex', JSON.stringify(semanticIndex));
  }

  private static extractKeywords(text: string): string[] {
    // Simple keyword extraction - in production, use proper NLP
    const stopWords = ['the', 'is', 'a', 'an', 'and', 'or', 'but', 'in', 'on', 'at', 'to', 'for', 'of', 'with', 'by'];
    return text.toLowerCase()
      .split(/\s+/)
      .filter(word => word.length > 3 && !stopWords.includes(word))
      .slice(0, 10);
  }

  private static getSemanticIndex(): Record<string, string[]> {
    const index = localStorage.getItem('semanticIndex');
    return index ? JSON.parse(index) : {};
  }
}