from fastapi import APIRouter, HTTPException, Body
from typing import Dict, Any

from app.services.calculator import calculator
from app.services.search import search_service
from app.services.weather import weather_service

router = APIRouter(prefix="/tools", tags=["Tools"])

@router.post("/calculate")
async def execute_calculation(
    payload: Dict[str, str] = Body(...)
):
    """
    Directly runs a mathematical expression calculation.
    """
    expr = payload.get("expression")
    if not expr:
        raise HTTPException(status_code=400, detail="Expression key is required.")
    
    result = calculator.evaluate(expr)
    return {"expression": expr, "result": result}

@router.post("/web-search")
async def execute_web_search(
    payload: Dict[str, Any] = Body(...)
):
    """
    Directly triggers a DuckDuckGo web search.
    """
    query = payload.get("query")
    if not query:
        raise HTTPException(status_code=400, detail="Query key is required.")
        
    limit = payload.get("limit", 4)
    results = search_service.search(query, max_results=limit)
    return {"query": query, "results": results}

@router.post("/weather")
async def execute_weather_lookup(
    payload: Dict[str, str] = Body(...)
):
    """
    Directly triggers an Open-Meteo weather lookup for a specific location.
    """
    location = payload.get("location")
    if not location:
        raise HTTPException(status_code=400, detail="Location key is required.")
        
    result = await weather_service.get_weather(location)
    if "error" in result:
        raise HTTPException(status_code=400, detail=result["error"])
        
    return result
