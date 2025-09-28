from flask import Flask, render_template, request, jsonify
from flask_cors import CORS
import json
import os
from typing import List, Dict, Any

app = Flask(__name__)
CORS(app)

class ESPTroubleshootingService:
    def __init__(self):
        self.data = None
        self.load_data()
    
    def load_data(self):
        """Load data from JSON file"""
        try:
            if os.path.exists("complete_esp_decision_tree.json"):
                with open("complete_esp_decision_tree.json", "r", encoding="utf-8") as f:
                    self.data = json.load(f)
                self.process_hierarchical_data()
                print("ESP data loaded successfully!")
                print(f"Loaded {len(self.processed_data)} records")
                print(f"Categories: {list(self.data.keys())}")
            else:
                print("JSON file not found!")
        except Exception as e:
            print(f"Error loading data: {str(e)}")
    
    def process_hierarchical_data(self):
        """Process the hierarchical JSON structure into flat records"""
        self.processed_data = []
        self.categories = list(self.data.keys())
        
        for category, subcategories in self.data.items():
            for subcategory, scenarios in subcategories.items():
                for scenario in scenarios:
                    record = {
                        'category': category,
                        'subcategory': subcategory,
                        'possible_cause': scenario.get('POSSIBLE CAUSE', ''),
                        'corrective_action': scenario.get('CORRECTIVE ACTION', '')
                    }
                    self.processed_data.append(record)
    
    def smart_search(self, prompt: str) -> List[Dict[str, Any]]:
        """Smart search function with ESP-specific pattern matching"""
        print(f"Debug: smart_search called with prompt: '{prompt}'")
        
        if self.data is None or prompt.strip() == "":
            print("Debug: No data or empty prompt")
            return []
        
        # Convert prompt to lowercase for case-insensitive search
        prompt_lower = prompt.lower().strip()
        print(f"Debug: prompt_lower: '{prompt_lower}'")
        
        # Check for multiple search terms separated by "and"
        multiple_searches = []
        if ' and ' in prompt_lower:
            search_terms = [term.strip() for term in prompt_lower.split(' and ')]
            multiple_searches = search_terms
            print(f"Debug: Multiple searches: {multiple_searches}")
        else:
            # Single search
            multiple_searches = [prompt_lower]
        
        results = []
        
        if len(multiple_searches) == 1:
            # Single search - normal behavior
            print(f"Debug: Searching for term: '{multiple_searches[0]}'")
            term_results = self._search_single_condition(multiple_searches[0])
            results.extend(term_results)
        else:
            # Multiple searches - find common results (intersection)
            print(f"Debug: Multiple searches - finding common results")
            all_term_results = []
            
            for search_term in multiple_searches:
                print(f"Debug: Searching for term: '{search_term}'")
                term_results = self._search_single_condition(search_term)
                all_term_results.append(term_results)
            
            # Find common results based on POSSIBLE CAUSE and CORRECTIVE ACTION
            if all_term_results:
                # Get all possible causes and corrective actions from ALL terms
                all_causes = set()
                all_actions = set()
                
                for term_results in all_term_results:
                    for result in term_results:
                        all_causes.add(result['possible_cause'])
                        all_actions.add(result['corrective_action'])
                
                print(f"Debug: All terms have {len(all_causes)} unique causes and {len(all_actions)} unique actions")
                
                # Find common causes and actions across all terms
                common_causes = set()
                common_actions = set()
                
                # For each cause, check if it exists in ALL terms
                for cause in all_causes:
                    exists_in_all_terms = True
                    for term_results in all_term_results:
                        term_causes = {result['possible_cause'] for result in term_results}
                        if cause not in term_causes:
                            exists_in_all_terms = False
                            break
                    if exists_in_all_terms:
                        common_causes.add(cause)
                
                # For each action, check if it exists in ALL terms
                for action in all_actions:
                    exists_in_all_terms = True
                    for term_results in all_term_results:
                        term_actions = {result['corrective_action'] for result in term_results}
                        if action not in term_actions:
                            exists_in_all_terms = False
                            break
                    if exists_in_all_terms:
                        common_actions.add(action)
                
                print(f"Debug: Common causes: {len(common_causes)}, Common actions: {len(common_actions)}")
                
                # Show only common results (intersection) for multiple searches
                print("Debug: Showing only common results (intersection) for multiple searches")
                common_results = []
                
                # Find results that exist in ALL terms
                for term_results in all_term_results:
                    for result in term_results:
                        # Check if this result exists in ALL other terms
                        exists_in_all = True
                        for other_term_results in all_term_results:
                            if other_term_results != term_results:  # Don't compare with itself
                                found_in_other = False
                                for other_result in other_term_results:
                                    if (result['possible_cause'] == other_result['possible_cause'] and 
                                        result['corrective_action'] == other_result['corrective_action']):
                                        found_in_other = True
                                        break
                                if not found_in_other:
                                    exists_in_all = False
                                    break
                        
                        if exists_in_all:
                            # Check if we already have this result
                            already_exists = False
                            for existing_result in common_results:
                                if (existing_result['possible_cause'] == result['possible_cause'] and 
                                    existing_result['corrective_action'] == result['corrective_action']):
                                    already_exists = True
                                    break
                            
                            if not already_exists:
                                common_results.append(result)
                
                # Now create results for ALL categories with the common causes/actions
                final_results = []
                for common_result in common_results:
                    # Add this result for each category that was searched
                    for term_results in all_term_results:
                        if term_results:  # Make sure term_results is not empty
                            # Get the first result to get the category info
                            first_result = term_results[0]
                            final_results.append({
                                'category': first_result['category'],
                                'subcategory': first_result['subcategory'],
                                'possible_cause': common_result['possible_cause'],
                                'corrective_action': common_result['corrective_action']
                            })
                
                # Sort results by category and subcategory for better organization
                final_results.sort(key=lambda x: (x['category'], x['subcategory']))
                
                results = final_results
                print(f"Debug: Showing {len(results)} common results across all categories")
        
        print(f"Debug: Found {len(results)} total results")
        return results
    
    def _search_single_condition(self, condition: str) -> List[Dict[str, Any]]:
        """Search for a single condition and return results"""
        results = []
        condition_lower = condition.lower()
        
        # Parse condition to extract main category and subcategory
        main_category, subcategory = self._parse_condition(condition_lower)
        
        print(f"Debug: Parsed condition - Main: '{main_category}', Sub: '{subcategory}'")
        
        # If category is not recognized, return empty results
        if main_category is None:
            print(f"Debug: Unknown category '{condition}' - returning empty results")
            return []
        
        # Search through all processed data
        for record in self.processed_data:
            record_category = str(record['category']) if record['category'] else ""
            record_subcategory = str(record['subcategory']) if record['subcategory'] else ""
            
            # Exact match for category and subcategory
            category_match = False
            subcategory_match = False
            
            if main_category:
                # Only exact category match - no partial matching
                if main_category == record_category:
                    category_match = True
            
            if subcategory:
                # Only exact subcategory match - no partial matching
                if subcategory == record_subcategory:
                    subcategory_match = True
            
            # Only add if both category and subcategory match
            if category_match and subcategory_match:
                print(f"Debug: Match found - Category: '{record_category}', Subcategory: '{record_subcategory}'")
                results.append({
                    'category': record['category'],
                    'subcategory': record['subcategory'],
                    'possible_cause': record['possible_cause'],
                    'corrective_action': record['corrective_action'],
                    'matched_condition': condition
                })
        
        return results
    
    def _parse_condition(self, condition: str) -> tuple:
        """Parse condition to extract main category and subcategory using JSON data"""
        condition = condition.strip()
        
        # Real ESP categories from JSON file (exact names)
        esp_categories = {
            'Unit (VSD-Switchboard) Condition': ['Unit will not start', 'unit_is_shutting_down', 'unit_is_running'],
            'FLOW RATE': ['No Flow Rate', 'LOW', 'NORMAL', 'HIGH'],
            'WELLHEAD PRESSURE': ['LOW', 'NORMAL', 'HIGH'],
            'OPERATING CURRENT': ['No output current', 'HIGH', 'LOW', '4_ERRATIC_CURRENT', '5_UNDERLOAD', '6_OVERLOAD'],
            'PUMP DISCHARGE PRESSURE': ['No Pressure', 'LOW', 'NORMAL', 'HIGH'],
            'PUMP INTAKE PRESSURE': ['HIGH', 'LOW', 'NORMAL'],
            'MOTOR TEMPERATURE': ['LOW', 'HIGH', 'NORMAL']
        }
        
        # Check for specific patterns using real categories
        for category, subcategories in esp_categories.items():
            for subcategory in subcategories:
                # Pattern: "subcategory category" (e.g., "high motor temperature")
                if f"{subcategory} {category}" in condition:
                    return category, subcategory
                # Pattern: "category subcategory" (e.g., "motor temperature high")
                if f"{category} {subcategory}" in condition:
                    return category, subcategory
        
        # Check for specific ESP terms using real names - using if instead of elif for better matching
        if 'flow rate' in condition:
            if 'no flow rate' in condition:
                return 'FLOW RATE', 'No Flow Rate'
            elif 'low flow rate' in condition or 'flow rate low' in condition:
                return 'FLOW RATE', 'LOW'
            elif 'high flow rate' in condition or 'flow rate high' in condition:
                return 'FLOW RATE', 'HIGH'
            else:
                return 'FLOW RATE', 'NORMAL'
        
        if 'wellhead pressure' in condition:
            if 'low' in condition:
                return 'WELLHEAD PRESSURE', 'LOW'
            elif 'high' in condition:
                return 'WELLHEAD PRESSURE', 'HIGH'
            else:
                return 'WELLHEAD PRESSURE', 'NORMAL'
        
        if 'pump discharge pressure' in condition:
            if 'no pressure' in condition:
                return 'PUMP DISCHARGE PRESSURE', 'No Pressure'
            elif 'low' in condition:
                return 'PUMP DISCHARGE PRESSURE', 'LOW'
            elif 'high' in condition:
                return 'PUMP DISCHARGE PRESSURE', 'HIGH'
            else:
                return 'PUMP DISCHARGE PRESSURE', 'NORMAL'
        
        if 'pump intake pressure' in condition:
            if 'low' in condition:
                return 'PUMP INTAKE PRESSURE', 'LOW'
            elif 'high' in condition:
                return 'PUMP INTAKE PRESSURE', 'HIGH'
            else:
                return 'PUMP INTAKE PRESSURE', 'NORMAL'
        
        if 'operating current' in condition or 'current' in condition:
            if 'no current' in condition:
                return 'OPERATING CURRENT', 'No output current'
            elif 'low current' in condition or 'current low' in condition:
                return 'OPERATING CURRENT', 'LOW'
            elif 'high current' in condition or 'current high' in condition:
                return 'OPERATING CURRENT', 'HIGH'
            elif 'erratic current' in condition:
                return 'OPERATING CURRENT', '4_ERRATIC_CURRENT'
            elif 'underload' in condition:
                return 'OPERATING CURRENT', '5_UNDERLOAD'
            elif 'overload' in condition:
                return 'OPERATING CURRENT', '6_OVERLOAD'
            else:
                return 'OPERATING CURRENT', 'NORMAL'
        
        if 'motor temperature' in condition or 'temperature' in condition:
            if 'low temperature' in condition or 'temperature low' in condition:
                return 'MOTOR TEMPERATURE', 'LOW'
            elif 'high temperature' in condition or 'temperature high' in condition:
                return 'MOTOR TEMPERATURE', 'HIGH'
            else:
                return 'MOTOR TEMPERATURE', 'NORMAL'
        
        if 'intake pressure' in condition:
            if 'low intake pressure' in condition or 'intake pressure low' in condition:
                return 'PUMP INTAKE PRESSURE', 'LOW'
            elif 'high intake pressure' in condition or 'intake pressure high' in condition:
                return 'PUMP INTAKE PRESSURE', 'HIGH'
            else:
                return 'PUMP INTAKE PRESSURE', 'NORMAL'
        
        if 'unit' in condition:
            if 'will not start' in condition:
                return 'Unit (VSD-Switchboard) Condition', 'Unit will not start'
            elif 'shutting down' in condition:
                return 'Unit (VSD-Switchboard) Condition', 'unit_is_shutting_down'
            elif 'running' in condition:
                return 'Unit (VSD-Switchboard) Condition', 'unit_is_running'
        
        # Fallback: return None for unknown categories
        return None, None
    
    def _matches_pattern_simple(self, text: str, pattern: str) -> bool:
        """Simple pattern matching for single condition search"""
        text_lower = text.lower().strip()
        pattern_lower = pattern.lower().strip()
        
        # Direct match
        if pattern_lower in text_lower:
            return True
        
        # Check for exact word matches
        pattern_words = pattern_lower.split()
        text_words = text_lower.split()
        
        # If all pattern words are in text words, it's a match
        if all(word in text_words for word in pattern_words):
            return True
        
        # Check priority patterns for better matching
        priority_patterns = [
            'low intake pressure', 'high intake pressure', 'intake pressure low', 'intake pressure high',
            'low flow rate', 'high flow rate', 'flow rate low', 'flow rate high',
            'low wellhead pressure', 'high wellhead pressure', 'wellhead pressure low', 'wellhead pressure high',
            'low motor temperature', 'high motor temperature', 'motor temperature low', 'motor temperature high',
            'low pump intake pressure', 'high pump intake pressure', 'pump intake pressure low', 'pump intake pressure high',
            'no flow rate', 'erratic current', 'steady current'
        ]
        
        for priority_pattern in priority_patterns:
            if priority_pattern in text_lower and priority_pattern in pattern_lower:
                return True
        
        return False
    
    def _results_match(self, result1: Dict[str, Any], result2: Dict[str, Any]) -> bool:
        """Check if two results are the same (for finding common results)"""
        return (result1['category'] == result2['category'] and 
                result1['subcategory'] == result2['subcategory'] and
                result1['possible_cause'] == result2['possible_cause'] and
                result1['corrective_action'] == result2['corrective_action'])

# Initialize service
service = ESPTroubleshootingService()

@app.route('/')
def home():
    return render_template('esp_website.html')

@app.route('/esp-website')
def esp_website():
    return render_template('esp_website.html')

@app.route('/api/data')
def get_data():
    """Return the complete ESP decision tree data"""
    try:
        return jsonify(service.data)
    except Exception as e:
        return jsonify({"error": str(e)}), 500

@app.route('/api/test')
def test():
    """Test endpoint to verify connection"""
    print("TEST ENDPOINT CALLED!")
    return jsonify({"message": "Backend is working!", "timestamp": "now"})

@app.route('/api/search', methods=['POST'])
def search():
    print("SEARCH ENDPOINT CALLED!")
    try:
        data = request.get_json()
        query = data.get('query', '')
        print(f"Received query: '{query}'")
        
        if not query:
            print("Empty query received")
            return jsonify({
                "success": False,
                "message": "Query is required",
                "results": []
            }), 400
        
        print(f"Processing query: '{query}'")
        results = service.smart_search(query)
        print(f"Found {len(results)} results")
        
        # Extract searched categories from query
        searched_categories = []
        if ' and ' in query.lower():
            search_terms = [term.strip() for term in query.lower().split(' and ')]
            for term in search_terms:
                category, subcategory = service._parse_condition(term)
                if category and category not in searched_categories:
                    searched_categories.append(category)
        else:
            category, subcategory = service._parse_condition(query)
            if category:
                searched_categories.append(category)
        
        print(f"Searched categories: {searched_categories}")
        print(f"Returning {len(results)} results")
        
        return jsonify({
            "success": True,
            "query": query,
            "total_results": len(results),
            "results": results,
            "searched_categories": searched_categories
        })
        
    except Exception as e:
        print(f"Error in search endpoint: {str(e)}")
        return jsonify({
            "success": False,
            "message": f"Error: {str(e)}",
            "results": []
        }), 500

if __name__ == '__main__':
    import os
    port = int(os.environ.get('PORT', 5000))
    print("Starting ESP Troubleshooting Web App...")
    print("App will be available at: http://localhost:5000")
    app.run(debug=True, host='0.0.0.0', port=port)