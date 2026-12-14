"""AI FAQ Chatbot: TF-IDF Vectorizer + Cosine Similarity (scikit-learn)."""
import os
import joblib
from sklearn.feature_extraction.text import TfidfVectorizer
from sklearn.metrics.pairwise import cosine_similarity

from .faq_data import FAQ_PAIRS

MODEL_DIR = os.path.join(os.path.dirname(__file__), "models")
BOT_PATH = os.path.join(MODEL_DIR, "faq_bot.joblib")
SIMILARITY_THRESHOLD = 0.25  # below this -> fallback message

FALLBACK = ("Sorry, I couldn't understand your question. Please contact the "
            "administrator or check the FAQ section.")


class FAQBot:
    def __init__(self, pairs=None):
        self.pairs = pairs or FAQ_PAIRS
        self.vectorizer = TfidfVectorizer(
            stop_words="english", ngram_range=(1, 2), min_df=1
        )
        questions = [q for q, _a in self.pairs]
        self.question_vectors = self.vectorizer.fit_transform(questions)

    def ask(self, question: str) -> dict:
        q = (question or "").strip()
        if not q:
            return {"answer": FALLBACK, "confidence": 0.0, "matched_question": None}
        vec = self.vectorizer.transform([q])
        sims = cosine_similarity(vec, self.question_vectors)[0]
        best_idx = int(sims.argmax())
        best_score = float(sims[best_idx])
        if best_score < SIMILARITY_THRESHOLD:
            return {"answer": FALLBACK, "confidence": round(best_score, 3),
                    "matched_question": None}
        return {
            "answer": self.pairs[best_idx][1],
            "confidence": round(best_score, 3),
            "matched_question": self.pairs[best_idx][0],
        }

    def suggested(self, n: int = 6) -> list:
        return [q for q, _a in self.pairs[:n]]

    def save(self):
        os.makedirs(MODEL_DIR, exist_ok=True)
        joblib.dump({"pairs": self.pairs}, BOT_PATH)

    @classmethod
    def load(cls) -> "FAQBot":
        """Load persisted bot, or rebuild from dataset (deterministic)."""
        if os.path.exists(BOT_PATH):
            try:
                data = joblib.load(BOT_PATH)
                return cls(pairs=data["pairs"])
            except Exception:
                pass
        bot = cls()
        bot.save()
        return bot
