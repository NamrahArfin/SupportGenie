from duckduckgo_search import DDGS
import logging
from typing import List, Dict

logger = logging.getLogger("supportgenie.search")

class WebSearchService:
    """
    Search capability using the free DuckDuckGo search library.
    It can return titles, snippets, and link URLs.
    """

    def search(self, query: str, max_results: int = 5) -> List[Dict[str, str]]:
        """
        Executes a query and returns a list of results containing title, body, and href.
        """
        query = query.strip()
        if not query:
            return []

        try:
            results = []
            with DDGS() as ddgs:
                ddg_results = ddgs.text(query, max_results=max_results)
                for r in ddg_results:
                    results.append({
                        "title": r.get("title", ""),
                        "snippet": r.get("body", ""),
                        "link": r.get("href", "")
                    })
            return results
        except Exception as e:
            logger.error(f"DuckDuckGo search failed for query '{query}': {str(e)}")
            # Return an empty list or mock indicating error to allow agent to handle it gracefully
            return []

search_service = WebSearchService()
