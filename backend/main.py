from flask import Flask, request, jsonify
from flask_cors import CORS
import requests

app = Flask(__name__)
CORS(app)

DBPEDIA_SPARQL_URL = "http://dbpedia.org/sparql"

def get_wikidata_infos(dbpedia_resource):
    query = f"""
    PREFIX owl: <http://www.w3.org/2002/07/owl#>
    SELECT ?wikidata WHERE {{
        <http://dbpedia.org/resource/{dbpedia_resource}> owl:sameAs ?wikidata .
        FILTER(STRSTARTS(STR(?wikidata), "http://www.wikidata.org/entity/"))
    }}
    """
    response = requests.get(DBPEDIA_SPARQL_URL, params={"query": query, "format": "json"})
    if response.status_code != 200:
        return None
    results = response.json().get("results", {}).get("bindings", [])
    if not results:
        return None
    
    wikidata_ids = [r["wikidata"]["value"].split("/")[-1] for r in results]

    min_id = min(wikidata_ids, key=lambda x: int(x[1:]))
    

    wikidata_urls = [r["wikidata"]["value"] for r in results]
    min_url = min(wikidata_urls, key=lambda x: int(x.split("/")[-1][1:])) 
    
    return (min_id, min_url)

@app.route("/state_wikidata", methods=["POST"])
def state_wikidata():
    data = request.get_json()
    state = data.get("state")
    if not state:
        return jsonify({"error": "Null State"}), 400

    dbpedia_resource_with_suffix = state.replace(" ", "_") + "_(state)"
    wikidata_infos = get_wikidata_infos(dbpedia_resource_with_suffix)

    if not wikidata_infos:
        dbpedia_resource_simple = state.replace(" ", "_")
        wikidata_infos = get_wikidata_infos(dbpedia_resource_simple)

    if not wikidata_infos:
        return jsonify({"error": "Wikidata ID not found"}), 404

    return jsonify({"infos": wikidata_infos})



WIKIDATA_SPARQL_URL = "https://query.wikidata.org/sparql"

@app.route("/state_population", methods=["POST"])
def state_population():
    data = request.get_json()
    wikidata_id = data.get("wikidata_id")
    if not wikidata_id:
        return jsonify({"error": "Missing wikidata_id"}), 400

    query = f"""
        SELECT ?population ?year WHERE {{
        wd:{wikidata_id} p:P1082 ?popStatement .
        ?popStatement ps:P1082 ?population .
        OPTIONAL {{ ?popStatement pq:P585 ?year . }}
        }}
        ORDER BY ?year
    """

    headers = {"Accept": "application/sparql-results+json"}
    response = requests.get(WIKIDATA_SPARQL_URL, params={"query": query}, headers=headers)

    if response.status_code != 200:
        return jsonify({"error": "Wikidata query failed"}), 500

    results = response.json().get("results", {}).get("bindings", [])

    population_by_year = []
    for r in results:
        population = int(r["population"]["value"])
        year = r.get("year", {}).get("value")
        population_by_year.append({"year": year, "population": population})


    return jsonify({"population": population_by_year})




if __name__ == "__main__":
    app.run(port=5000, debug=True)
