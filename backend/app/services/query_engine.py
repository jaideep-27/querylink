"""
Production Query Engine for QueryLink

Advanced natural language to SQL conversion with AI capabilities.
Handles complex queries with intelligent optimization and caching.
"""

import re
import logging
import json
import hashlib
import asyncio
from typing import Dict, List, Optional, Any, Tuple
from datetime import datetime
from dataclasses import dataclass

logger = logging.getLogger(__name__)

# Configuration fallback
class Config:
    GEMINI_API_KEY = "AIzaSyAQ4QNUsE7cQR_eL_BKdQMKDjhQYexdx_8"

# Try importing from config
try:
    from ..core.config import settings
except ImportError:
    settings = Config()

# Try importing AI client
HAS_GEMINI = False
try:
    import google.generativeai as genai
    HAS_GEMINI = True
except ImportError:
    pass


@dataclass
class QueryResult:
    """Structured query result with metadata."""
    sql: str
    success: bool
    error_message: Optional[str] = None
    confidence: float = 0.0
    query_type: str = 'unknown'
    tables_used: List[str] = None
    columns_used: List[str] = None
    optimization_applied: bool = False
    execution_time: float = 0.0
    
    def __post_init__(self):
        if self.tables_used is None:
            self.tables_used = []
        if self.columns_used is None:
            self.columns_used = []


class ProductionQueryEngine:
    """
    Production-grade natural language to SQL query engine.
    
    Features:
    - Advanced Gemini AI integration for complex query understanding
    - Intelligent schema mapping and column inference
    - Query optimization and performance analysis
    - Support for aggregations, joins, filters, and subqueries
    - Robust error handling and fallback mechanisms
    - Caching for improved performance
    - Security through SQL injection prevention
    """
    
    def __init__(self, schema_discovery_service):
        """Initialize the query engine."""
        self.logger = logging.getLogger(self.__class__.__name__)
        self.schema_discovery = schema_discovery_service
        
        # Initialize AI client
        self.gemini_client = None
        self._initialize_gemini()
        
        # Query cache for performance
        self.query_cache = {}
        
        # SQL templates for common queries
        self.sql_templates = {
            'count_all': "SELECT COUNT(*) as count FROM {table}",
            'count_with_filter': "SELECT COUNT(*) as count FROM {table} WHERE {conditions}",
            'select_all': "SELECT * FROM {table}",
            'select_with_filter': "SELECT {columns} FROM {table} WHERE {conditions}",
            'group_by_count': "SELECT {group_columns}, COUNT(*) as count FROM {table} GROUP BY {group_columns}",
            'average': "SELECT AVG({column}) as average FROM {table}",
            'sum': "SELECT SUM({column}) as total FROM {table}",
            'max': "SELECT MAX({column}) as maximum FROM {table}",
            'min': "SELECT MIN({column}) as minimum FROM {table}",
            'join_simple': "SELECT {columns} FROM {table1} t1 JOIN {table2} t2 ON {join_condition}",
        }
        
        # Query classification patterns
        self.query_patterns = {
            'count': r'(?:how many|count|number of)',
            'list': r'(?:list|show|get|find|display)',
            'average': r'(?:average|avg|mean)',
            'sum': r'(?:sum|total|add up)',
            'max': r'(?:maximum|max|highest|top|largest)',
            'min': r'(?:minimum|min|lowest|smallest)',
            'filter': r'(?:where|with|having|only|just)',
            'group': r'(?:by|per|each|group)',
            'join': r'(?:and|with|along with|together)',
            'order': r'(?:sort|order|arrange|rank)',
        }
        
        # Safe column mappings for common employee data queries
        self.common_mappings = {
            'name': ['first_name', 'last_name', 'full_name', 'name'],
            'email': ['email', 'email_address', 'work_email'],
            'department': ['department', 'dept', 'department_name'],
            'salary': ['salary', 'wage', 'pay', 'compensation'],
            'hire_date': ['hire_date', 'start_date', 'employment_date'],
            'position': ['position', 'title', 'job_title', 'position_title'],
            'manager': ['manager', 'supervisor', 'boss', 'manager_id']
        }
    
    def _initialize_gemini(self):
        """Initialize Gemini AI client."""
        if not HAS_GEMINI:
            self.logger.warning("Gemini AI library not available")
            return
        
        try:
            api_key = getattr(settings, 'GEMINI_API_KEY', None)
            if api_key and api_key != 'your_api_key_here':
                genai.configure(api_key=api_key)
                self.gemini_client = genai.GenerativeModel('gemini-1.5-flash')
                self.logger.info("Gemini AI client initialized successfully")
            else:
                self.logger.warning("Gemini API key not configured")
        except Exception as e:
            self.logger.error(f"Failed to initialize Gemini client: {e}")
    
    async def process_query(self, natural_query: str, schema: Dict[str, Any], 
                          database_type: str = 'sqlite') -> QueryResult:
        """
        Process natural language query and convert to SQL.
        
        Args:
            natural_query: User's natural language query
            schema: Database schema from schema discovery
            database_type: Type of database (sqlite, postgresql, mysql, etc.)
            
        Returns:
            QueryResult with generated SQL and metadata
        """
        start_time = datetime.now()
        self.logger.info(f"Processing query: '{natural_query}'")
        
        try:
            # Check cache first
            cache_key = self._get_cache_key(natural_query, schema)
            if cache_key in self.query_cache:
                cached_result = self.query_cache[cache_key]
                cached_result.execution_time = (datetime.now() - start_time).total_seconds()
                self.logger.info("Using cached query result")
                return cached_result
            
            # Analyze and map the query
            query_analysis = self._analyze_query(natural_query)
            schema_mapping = self.schema_discovery.map_natural_language_to_schema(natural_query, schema)
            
            # Generate SQL using AI if available, otherwise use rule-based
            if self.gemini_client:
                result = await self._generate_sql_with_ai(
                    natural_query, schema, query_analysis, schema_mapping, database_type
                )
            else:
                result = await self._generate_sql_rule_based(
                    natural_query, schema, query_analysis, schema_mapping
                )
            
            # Add execution time
            result.execution_time = (datetime.now() - start_time).total_seconds()
            
            # Cache successful results
            if result.success:
                self.query_cache[cache_key] = result
            
            return result
            
        except Exception as e:
            self.logger.error(f"Query processing failed: {e}")
            return QueryResult(
                sql="",
                success=False,
                error_message=str(e),
                execution_time=(datetime.now() - start_time).total_seconds()
            )
    
    def _analyze_query(self, query: str) -> Dict[str, Any]:
        """Analyze query to determine type and components."""
        query_lower = query.lower()
        
        analysis = {
            'query_type': 'select',
            'concepts': [],
            'complexity': 'simple',
            'requires_aggregation': False,
            'requires_join': False,
            'requires_grouping': False,
            'requires_ordering': False,
            'requires_filtering': False
        }
        
        # Detect query patterns
        for concept, pattern in self.query_patterns.items():
            if re.search(pattern, query_lower):
                analysis['concepts'].append(concept)
        
        # Determine query type
        if 'count' in analysis['concepts']:
            analysis['query_type'] = 'count'
            analysis['requires_aggregation'] = True
        elif any(agg in analysis['concepts'] for agg in ['average', 'sum', 'max', 'min']):
            analysis['query_type'] = 'aggregation'
            analysis['requires_aggregation'] = True
        elif 'list' in analysis['concepts']:
            analysis['query_type'] = 'select'
        
        # Detect complexity indicators
        complexity_score = 0
        
        if 'join' in analysis['concepts']:
            analysis['requires_join'] = True
            complexity_score += 3
        
        if 'group' in analysis['concepts']:
            analysis['requires_grouping'] = True
            complexity_score += 2
        
        if 'filter' in analysis['concepts']:
            analysis['requires_filtering'] = True
            complexity_score += 1
        
        if 'order' in analysis['concepts']:
            analysis['requires_ordering'] = True
            complexity_score += 1
        
        # Determine complexity
        if complexity_score <= 1:
            analysis['complexity'] = 'simple'
        elif complexity_score <= 3:
            analysis['complexity'] = 'moderate'
        else:
            analysis['complexity'] = 'complex'
        
        return analysis
    
    async def _generate_sql_with_ai(self, natural_query: str, schema: Dict[str, Any],
                                   query_analysis: Dict[str, Any], schema_mapping: Dict[str, Any],
                                   database_type: str) -> QueryResult:
        """Generate SQL using Gemini AI."""
        try:
            # Create comprehensive prompt
            prompt = self._create_ai_prompt(natural_query, schema, query_analysis, database_type)
            
            # Get AI response
            response = self.gemini_client.generate_content(prompt)
            ai_sql = self._extract_sql_from_response(response.text)
            
            if ai_sql:
                # Validate and optimize the SQL
                validated_sql = self._validate_and_optimize_sql(ai_sql, schema)
                
                return QueryResult(
                    sql=validated_sql,
                    success=True,
                    confidence=0.9,  # High confidence for AI-generated queries
                    query_type=query_analysis['query_type'],
                    tables_used=self._extract_tables_from_sql(validated_sql),
                    columns_used=self._extract_columns_from_sql(validated_sql),
                    optimization_applied=validated_sql != ai_sql
                )
            else:
                # Fallback to rule-based if AI fails
                return await self._generate_sql_rule_based(
                    natural_query, schema, query_analysis, schema_mapping
                )
                
        except Exception as e:
            self.logger.warning(f"AI SQL generation failed: {e}, falling back to rules")
            return await self._generate_sql_rule_based(
                natural_query, schema, query_analysis, schema_mapping
            )
    
    def _create_ai_prompt(self, natural_query: str, schema: Dict[str, Any],
                         query_analysis: Dict[str, Any], database_type: str) -> str:
        """Create comprehensive AI prompt for SQL generation."""
        
        # Schema summary for context
        tables_info = []
        for table_name, table_info in schema.get('tables', {}).items():
            columns = [f"{col['name']} ({col['type']})" for col in table_info.get('columns', [])]
            tables_info.append(f"- {table_name}: {', '.join(columns[:10])}")  # Limit columns
        
        # Relationships info
        relationships_info = []
        for rel in schema.get('relationships', []):
            relationships_info.append(
                f"- {rel['from_table']}.{rel['from_column']} -> {rel['to_table']}.{rel['to_column']}"
            )
        
        prompt = f"""
You are an expert SQL query generator. Convert the natural language query to a valid {database_type.upper()} SQL query.

Natural Language Query: "{natural_query}"

Database Schema:
Tables:
{chr(10).join(tables_info)}

Relationships:
{chr(10).join(relationships_info) if relationships_info else 'None detected'}

Query Analysis:
- Type: {query_analysis['query_type']}
- Complexity: {query_analysis['complexity']}
- Concepts: {', '.join(query_analysis['concepts'])}

Requirements:
1. Generate ONLY valid {database_type.upper()} SQL
2. Use proper table and column names from the schema
3. Include appropriate JOINs when referencing multiple tables
4. Use aliases for better readability
5. Add proper WHERE clauses for filtering
6. Include ORDER BY for sorted results when appropriate
7. Ensure the query is safe and follows best practices

Return ONLY the SQL query, no explanations or markdown formatting.
"""
        
        return prompt
    
    def _extract_sql_from_response(self, response_text: str) -> Optional[str]:
        """Extract SQL from AI response."""
        if not response_text:
            return None
        
        # Try to find SQL in code blocks
        sql_patterns = [
            r'```sql\s*\n?(.*?)\n?```',  # SQL code blocks
            r'```\s*\n?(SELECT.*?);?\s*```',  # Generic code blocks with SELECT
            r'(SELECT.*?);?$',  # Direct SQL statements
        ]
        
        for pattern in sql_patterns:
            match = re.search(pattern, response_text, re.DOTALL | re.IGNORECASE)
            if match:
                sql = match.group(1).strip()
                # Clean up the SQL
                sql = re.sub(r'\s+', ' ', sql)  # Normalize whitespace
                sql = sql.rstrip(';')  # Remove trailing semicolon
                if sql.upper().startswith('SELECT'):
                    return sql
        
        # If no pattern matches, check if the entire response is SQL
        cleaned_response = response_text.strip()
        if cleaned_response.upper().startswith('SELECT'):
            return cleaned_response.rstrip(';')
        
        return None
    
    async def _generate_sql_rule_based(self, natural_query: str, schema: Dict[str, Any],
                                     query_analysis: Dict[str, Any], 
                                     schema_mapping: Dict[str, Any]) -> QueryResult:
        """Generate SQL using rule-based approach."""
        try:
            # Determine primary table
            primary_table = self._determine_primary_table(schema_mapping, schema)
            if not primary_table:
                return QueryResult(
                    sql="",
                    success=False,
                    error_message="Cannot determine primary table from query",
                    confidence=0.0
                )
            
            # Build SQL based on query type
            if query_analysis['query_type'] == 'count':
                sql = self._build_count_query(natural_query, primary_table, schema_mapping, schema)
            elif query_analysis['query_type'] == 'aggregation':
                sql = self._build_aggregation_query(natural_query, primary_table, schema_mapping, schema)
            else:
                sql = self._build_select_query(natural_query, primary_table, schema_mapping, schema)
            
            if sql:
                return QueryResult(
                    sql=sql,
                    success=True,
                    confidence=0.7,  # Moderate confidence for rule-based
                    query_type=query_analysis['query_type'],
                    tables_used=[primary_table],
                    columns_used=self._extract_columns_from_sql(sql)
                )
            else:
                return QueryResult(
                    sql="",
                    success=False,
                    error_message="Could not generate SQL from query",
                    confidence=0.0
                )
                
        except Exception as e:
            return QueryResult(
                sql="",
                success=False,
                error_message=f"Rule-based generation failed: {e}",
                confidence=0.0
            )
    
    def _determine_primary_table(self, schema_mapping: Dict[str, Any], 
                                schema: Dict[str, Any]) -> Optional[str]:
        """Determine the primary table for the query."""
        # Check mapped tables
        mapped_tables = list(schema_mapping.get('tables', {}).values())
        if mapped_tables:
            return mapped_tables[0]
        
        # Default to employees table if it exists
        tables = schema.get('tables', {})
        for table_name in tables.keys():
            if 'employee' in table_name.lower():
                return table_name
        
        # Return first table as fallback
        if tables:
            return list(tables.keys())[0]
        
        return None
    
    def _build_count_query(self, natural_query: str, table: str, 
                          schema_mapping: Dict[str, Any], schema: Dict[str, Any]) -> str:
        """Build COUNT query."""
        base_sql = f"SELECT COUNT(*) as count FROM {table}"
        
        # Add WHERE clause if filtering is needed
        where_clause = self._build_where_clause(natural_query, table, schema_mapping, schema)
        if where_clause:
            base_sql += f" WHERE {where_clause}"
        
        return base_sql
    
    def _build_select_query(self, natural_query: str, table: str,
                           schema_mapping: Dict[str, Any], schema: Dict[str, Any]) -> str:
        """Build SELECT query."""
        # Determine columns to select
        columns = self._determine_select_columns(natural_query, table, schema_mapping, schema)
        
        if not columns:
            columns = "*"
        else:
            columns = ", ".join(columns)
        
        base_sql = f"SELECT {columns} FROM {table}"
        
        # Add WHERE clause
        where_clause = self._build_where_clause(natural_query, table, schema_mapping, schema)
        if where_clause:
            base_sql += f" WHERE {where_clause}"
        
        # Add ORDER BY if needed
        order_clause = self._build_order_clause(natural_query, table, schema)
        if order_clause:
            base_sql += f" ORDER BY {order_clause}"
        
        # Add LIMIT for safety
        if "limit" not in natural_query.lower():
            base_sql += " LIMIT 100"
        
        return base_sql
    
    def _build_aggregation_query(self, natural_query: str, table: str,
                                schema_mapping: Dict[str, Any], schema: Dict[str, Any]) -> str:
        """Build aggregation query (AVG, SUM, MAX, MIN)."""
        query_lower = natural_query.lower()
        
        # Determine aggregation function
        agg_function = "AVG"  # Default
        if "sum" in query_lower or "total" in query_lower:
            agg_function = "SUM"
        elif "max" in query_lower or "highest" in query_lower:
            agg_function = "MAX"
        elif "min" in query_lower or "lowest" in query_lower:
            agg_function = "MIN"
        
        # Find numeric column (likely salary)
        numeric_column = self._find_numeric_column(table, schema)
        if not numeric_column:
            numeric_column = "*"
        
        base_sql = f"SELECT {agg_function}({numeric_column}) as result FROM {table}"
        
        # Add WHERE clause
        where_clause = self._build_where_clause(natural_query, table, schema_mapping, schema)
        if where_clause:
            base_sql += f" WHERE {where_clause}"
        
        return base_sql
    
    def _build_where_clause(self, natural_query: str, table: str,
                           schema_mapping: Dict[str, Any], schema: Dict[str, Any]) -> Optional[str]:
        """Build WHERE clause from natural query."""
        query_lower = natural_query.lower()
        conditions = []
        
        # Look for department filters
        if "engineering" in query_lower:
            conditions.append("department_id = 1")
        elif "sales" in query_lower:
            conditions.append("department_id = 2")
        elif "marketing" in query_lower:
            conditions.append("department_id = 3")
        
        # Look for status filters
        if "active" in query_lower:
            conditions.append("employment_status = 'active'")
        
        # Look for salary filters
        salary_match = re.search(r'salary.*?(\d+)', query_lower)
        if salary_match:
            salary_value = salary_match.group(1)
            if "greater than" in query_lower or "above" in query_lower or ">" in query_lower:
                conditions.append(f"salary > {salary_value}")
            elif "less than" in query_lower or "below" in query_lower or "<" in query_lower:
                conditions.append(f"salary < {salary_value}")
        
        return " AND ".join(conditions) if conditions else None
    
    def _build_order_clause(self, natural_query: str, table: str, schema: Dict[str, Any]) -> Optional[str]:
        """Build ORDER BY clause."""
        query_lower = natural_query.lower()
        
        if "salary" in query_lower:
            if "highest" in query_lower or "desc" in query_lower:
                return "salary DESC"
            else:
                return "salary ASC"
        
        if "name" in query_lower:
            return "last_name ASC"
        
        if "date" in query_lower:
            return "hire_date DESC"
        
        return None
    
    def _determine_select_columns(self, natural_query: str, table: str,
                                 schema_mapping: Dict[str, Any], schema: Dict[str, Any]) -> List[str]:
        """Determine which columns to select."""
        query_lower = natural_query.lower()
        columns = []
        
        # Get table schema
        table_info = schema.get('tables', {}).get(table, {})
        available_columns = [col['name'] for col in table_info.get('columns', [])]
        
        # Map common requests to columns
        if "name" in query_lower:
            for col in available_columns:
                if any(name_col in col.lower() for name_col in ['first_name', 'last_name', 'name']):
                    columns.append(col)
        
        if "email" in query_lower:
            for col in available_columns:
                if 'email' in col.lower():
                    columns.append(col)
        
        if "salary" in query_lower or "pay" in query_lower:
            for col in available_columns:
                if any(sal_col in col.lower() for sal_col in ['salary', 'wage', 'pay']):
                    columns.append(col)
        
        if "department" in query_lower:
            for col in available_columns:
                if 'department' in col.lower():
                    columns.append(col)
        
        # If no specific columns found, return basic employee info
        if not columns and 'employees' in table.lower():
            basic_columns = ['first_name', 'last_name', 'email', 'position_title']
            columns = [col for col in basic_columns if col in available_columns]
        
        return columns
    
    def _find_numeric_column(self, table: str, schema: Dict[str, Any]) -> Optional[str]:
        """Find a numeric column in the table (typically salary)."""
        table_info = schema.get('tables', {}).get(table, {})
        
        for col in table_info.get('columns', []):
            col_name = col['name'].lower()
            col_type = col.get('type', '').upper()
            
            # Look for salary columns first
            if any(sal_word in col_name for sal_word in ['salary', 'wage', 'pay', 'compensation']):
                return col['name']
            
            # Then any numeric column
            if any(num_type in col_type for num_type in ['INTEGER', 'DECIMAL', 'FLOAT', 'NUMERIC']):
                return col['name']
        
        return None
    
    def _validate_and_optimize_sql(self, sql: str, schema: Dict[str, Any]) -> str:
        """Validate and optimize generated SQL."""
        # Basic SQL injection prevention
        dangerous_keywords = ['DROP', 'DELETE', 'INSERT', 'UPDATE', 'ALTER', 'CREATE', 'TRUNCATE']
        sql_upper = sql.upper()
        
        for keyword in dangerous_keywords:
            if keyword in sql_upper:
                raise ValueError(f"Potentially dangerous SQL keyword detected: {keyword}")
        
        # Ensure LIMIT is present for SELECT queries
        if sql_upper.strip().startswith('SELECT') and 'LIMIT' not in sql_upper:
            sql += ' LIMIT 100'
        
        return sql
    
    def _extract_tables_from_sql(self, sql: str) -> List[str]:
        """Extract table names from SQL query."""
        # Simple regex to find table names after FROM and JOIN
        tables = []
        patterns = [
            r'FROM\s+(\w+)',
            r'JOIN\s+(\w+)',
        ]
        
        for pattern in patterns:
            matches = re.findall(pattern, sql, re.IGNORECASE)
            tables.extend(matches)
        
        return list(set(tables))
    
    def _extract_columns_from_sql(self, sql: str) -> List[str]:
        """Extract column names from SQL query."""
        # Simple extraction - in production would use SQL parser
        columns = []
        
        # Extract from SELECT clause
        select_match = re.search(r'SELECT\s+(.*?)\s+FROM', sql, re.IGNORECASE | re.DOTALL)
        if select_match:
            select_clause = select_match.group(1)
            if select_clause.strip() != '*':
                # Split by comma and clean up
                column_parts = [part.strip() for part in select_clause.split(',')]
                for part in column_parts:
                    # Extract column name (before AS if present)
                    col_match = re.search(r'(\w+)', part)
                    if col_match:
                        columns.append(col_match.group(1))
        
        return columns
    
    def _get_cache_key(self, query: str, schema: Dict[str, Any]) -> str:
        """Generate cache key for query."""
        schema_hash = hashlib.md5(json.dumps(schema, sort_keys=True).encode()).hexdigest()[:8]
        query_hash = hashlib.md5(query.lower().encode()).hexdigest()[:8]
        return f"{query_hash}_{schema_hash}"
    
    async def explain_query(self, sql: str) -> Dict[str, Any]:
        """Provide explanation of generated SQL query."""
        explanation = {
            'sql': sql,
            'query_type': 'unknown',
            'operations': [],
            'complexity': 'simple',
            'performance_notes': []
        }
        
        sql_upper = sql.upper()
        
        # Determine query type
        if sql_upper.startswith('SELECT COUNT'):
            explanation['query_type'] = 'count'
            explanation['operations'].append('Counting rows')
        elif any(agg in sql_upper for agg in ['AVG(', 'SUM(', 'MAX(', 'MIN(']):
            explanation['query_type'] = 'aggregation'
            explanation['operations'].append('Performing aggregation')
        elif sql_upper.startswith('SELECT'):
            explanation['query_type'] = 'select'
            explanation['operations'].append('Selecting data')
        
        # Check for operations
        if 'JOIN' in sql_upper:
            explanation['operations'].append('Joining multiple tables')
            explanation['complexity'] = 'moderate'
        
        if 'WHERE' in sql_upper:
            explanation['operations'].append('Filtering results')
        
        if 'GROUP BY' in sql_upper:
            explanation['operations'].append('Grouping results')
            explanation['complexity'] = 'moderate'
        
        if 'ORDER BY' in sql_upper:
            explanation['operations'].append('Sorting results')
        
        # Performance notes
        if 'LIMIT' not in sql_upper and explanation['query_type'] == 'select':
            explanation['performance_notes'].append('Consider adding LIMIT for better performance')
        
        if 'JOIN' in sql_upper and 'WHERE' not in sql_upper:
            explanation['performance_notes'].append('Joins without WHERE clause may be slow')
        
        return explanation


# Global service instance - will be initialized by main app
query_engine = None

def get_query_engine(schema_discovery_service=None):
    """Get or create query engine instance."""
    global query_engine
    if query_engine is None and schema_discovery_service:
        query_engine = ProductionQueryEngine(schema_discovery_service)
    return query_engine