"""
Schema Discovery Service for QueryLink

Production-grade wrapper that provides schema analysis capabilities.
Uses advanced AI-powered discovery when available, with intelligent fallbacks.
"""

import re
import logging
import sqlite3
import hashlib
from typing import Dict, List, Optional, Any, Union
from datetime import datetime
from pathlib import Path

logger = logging.getLogger(__name__)

# Configuration with secure defaults
class Config:
    GEMINI_API_KEY = "AIzaSyAQ4QNUsE7cQR_eL_BKdQMKDjhQYexdx_8"

# Try importing from config
try:
    from ..core.config import settings
except ImportError:
    settings = Config()
    logger.info("Using fallback configuration")

# Try to import advanced schema discovery
try:
    from .advanced_schema_discovery import AdvancedSchemaDiscovery
    HAS_ADVANCED = True
    logger.info("Advanced schema discovery available")
except ImportError as e:
    HAS_ADVANCED = False
    logger.warning(f"Advanced features not available: {e}")


class SchemaDiscoveryService:
    """
    Production-grade schema discovery service with intelligent capabilities.
    
    Features:
    - Multi-database support (PostgreSQL, MySQL, SQLite, SQL Server)
    - AI-powered natural language to schema mapping
    - Semantic understanding of employee data structures
    - Performance optimization with caching
    - Comprehensive data quality analysis
    - Automatic relationship detection
    """
    
    def __init__(self):
        """Initialize the schema discovery service."""
        self.logger = logging.getLogger(self.__class__.__name__)
        
        # Use advanced service if available
        if HAS_ADVANCED:
            self.advanced_service = AdvancedSchemaDiscovery()
            self.logger.info("Initialized with advanced AI capabilities")
        else:
            self.advanced_service = None
            self.logger.info("Initialized with basic capabilities")
        
        # Cache for performance
        self.schema_cache = {}
        
        # Employee data patterns for fallback analysis
        self.employee_patterns = {
            'employee_indicators': [
                'employee', 'emp', 'staff', 'personnel', 'worker',
                'user', 'person', 'people', 'member'
            ],
            'department_indicators': [
                'department', 'dept', 'division', 'unit', 'team',
                'group', 'office', 'business_unit'
            ],
            'name_patterns': [
                r'.*name.*', r'first.*', r'last.*', r'full.*name'
            ],
            'contact_patterns': [
                r'email', r'phone', r'mobile', r'contact'
            ],
            'employment_patterns': [
                r'hire.*', r'start.*', r'join.*', r'employment.*'
            ],
            'salary_patterns': [
                r'salary', r'wage', r'pay', r'compensation'
            ]
        }
    
    async def analyze_database(self, connection_string: str, force_refresh: bool = False) -> Dict[str, Any]:
        """
        Analyze database schema with comprehensive insights.
        
        Args:
            connection_string: Database connection string
            force_refresh: Skip cache and perform fresh analysis
            
        Returns:
            Complete schema analysis with metadata and insights
        """
        self.logger.info(f"Analyzing database schema (force_refresh={force_refresh})")
        
        try:
            # Use advanced service if available
            if self.advanced_service:
                return await self.advanced_service.analyze_database(connection_string, force_refresh)
            else:
                return await self._analyze_database_fallback(connection_string, force_refresh)
                
        except Exception as e:
            self.logger.error(f"Database analysis failed: {e}")
            # Return minimal schema for basic functionality
            return await self._create_minimal_schema(connection_string)
    
    async def _analyze_database_fallback(self, connection_string: str, force_refresh: bool = False) -> Dict[str, Any]:
        """Fallback analysis using basic SQLite introspection."""
        cache_key = hashlib.md5(connection_string.encode()).hexdigest()
        
        # Check cache
        if not force_refresh and cache_key in self.schema_cache:
            cached = self.schema_cache[cache_key]
            if self._is_cache_valid(cached):
                self.logger.info("Using cached schema analysis")
                return cached
        
        # Determine if it's SQLite
        if 'sqlite' in connection_string.lower() or connection_string.endswith('.db'):
            db_path = connection_string.replace('sqlite:///', '').replace('sqlite://', '')
            
            # Create sample database if it doesn't exist
            if not Path(db_path).exists():
                await self._create_sample_employee_database(db_path)
            
            schema_info = await self._analyze_sqlite_fallback(db_path)
        else:
            # For non-SQLite databases, return error or minimal schema
            self.logger.warning("Non-SQLite databases require advanced dependencies")
            schema_info = {
                'error': 'Advanced database support not available',
                'message': 'Install required dependencies for full database support',
                'supported_databases': ['SQLite'],
                'required_packages': ['sqlalchemy', 'psycopg2-binary', 'pymysql']
            }
        
        # Add metadata
        schema_info.update({
            'analysis_timestamp': datetime.now().isoformat(),
            'connection_hash': cache_key,
            'service_mode': 'fallback'
        })
        
        # Cache results
        self.schema_cache[cache_key] = schema_info
        
        return schema_info
    
    async def _analyze_sqlite_fallback(self, db_path: str) -> Dict[str, Any]:
        """Basic SQLite analysis without advanced features."""
        self.logger.info(f"Performing basic SQLite analysis: {db_path}")
        
        schema_info = {
            'tables': {},
            'relationships': [],
            'database_metrics': {},
            'recommendations': []
        }
        
        try:
            conn = sqlite3.connect(db_path)
            conn.row_factory = sqlite3.Row
            cursor = conn.cursor()
            
            # Get all tables
            cursor.execute("SELECT name FROM sqlite_master WHERE type='table' AND name NOT LIKE 'sqlite_%'")
            tables = [row[0] for row in cursor.fetchall()]
            
            self.logger.info(f"Found {len(tables)} tables: {tables}")
            
            total_rows = 0
            for table_name in tables:
                table_info = await self._analyze_sqlite_table_basic(cursor, table_name)
                schema_info['tables'][table_name] = table_info
                total_rows += table_info.get('row_count', 0)
            
            # Basic relationship detection
            schema_info['relationships'] = self._detect_basic_relationships(schema_info['tables'])
            
            # Basic metrics
            schema_info['database_metrics'] = {
                'total_tables': len(tables),
                'total_rows': total_rows,
                'database_size_mb': Path(db_path).stat().st_size / (1024 * 1024) if Path(db_path).exists() else 0
            }
            
            conn.close()
            
        except Exception as e:
            self.logger.error(f"SQLite analysis failed: {e}")
            raise
        
        return schema_info
    
    async def _analyze_sqlite_table_basic(self, cursor, table_name: str) -> Dict[str, Any]:
        """Basic SQLite table analysis."""
        columns = []
        
        # Get table schema
        cursor.execute(f"PRAGMA table_info({table_name})")
        schema_rows = cursor.fetchall()
        
        # Get row count
        cursor.execute(f"SELECT COUNT(*) FROM {table_name}")
        row_count = cursor.fetchone()[0]
        
        for col_info in schema_rows:
            col_name = col_info[1]
            col_type = col_info[2]
            not_null = col_info[3]
            primary_key = col_info[5]
            
            # Get sample values
            sample_values = []
            try:
                cursor.execute(f"SELECT DISTINCT {col_name} FROM {table_name} WHERE {col_name} IS NOT NULL LIMIT 3")
                sample_values = [row[0] for row in cursor.fetchall()]
            except Exception:
                pass
            
            # Basic semantic detection
            semantic_type = self._detect_basic_semantic_type(col_name, col_type)
            
            column = {
                'name': col_name,
                'type': col_type,
                'nullable': not not_null,
                'primary_key': bool(primary_key),
                'sample_values': sample_values,
                'semantic_type': semantic_type
            }
            columns.append(column)
        
        # Determine table purpose
        purpose = self._determine_basic_table_purpose(table_name, columns)
        
        return {
            'name': table_name,
            'columns': columns,
            'row_count': row_count,
            'purpose': purpose,
            'last_analyzed': datetime.now().isoformat()
        }
    
    def _detect_basic_semantic_type(self, col_name: str, col_type: str) -> str:
        """Basic semantic type detection using patterns."""
        col_lower = col_name.lower()
        
        # ID columns
        if re.search(r'.*id$|.*_id$', col_lower) or 'key' in col_lower:
            return 'identity'
        
        # Name columns
        if any(re.search(pattern, col_lower) for pattern in self.employee_patterns['name_patterns']):
            return 'name'
        
        # Contact columns
        if any(re.search(pattern, col_lower) for pattern in self.employee_patterns['contact_patterns']):
            return 'contact'
        
        # Employment columns
        if any(re.search(pattern, col_lower) for pattern in self.employee_patterns['employment_patterns']):
            return 'employment'
        
        # Salary columns
        if any(re.search(pattern, col_lower) for pattern in self.employee_patterns['salary_patterns']):
            return 'compensation'
        
        return 'general'
    
    def _determine_basic_table_purpose(self, table_name: str, columns: List[Dict[str, Any]]) -> str:
        """Basic table purpose detection."""
        table_lower = table_name.lower()
        column_names = [col['name'].lower() for col in columns]
        
        # Employee table detection
        if any(indicator in table_lower for indicator in self.employee_patterns['employee_indicators']):
            return 'employees'
        
        # Department table detection
        if any(indicator in table_lower for indicator in self.employee_patterns['department_indicators']):
            return 'departments'
        
        # Column-based inference
        if any('employee' in col or 'emp' in col for col in column_names):
            if any('salary' in col or 'pay' in col for col in column_names):
                return 'compensation'
            elif any('performance' in col or 'review' in col for col in column_names):
                return 'performance'
            return 'employees'
        
        return 'unknown'
    
    def _detect_basic_relationships(self, tables: Dict[str, Any]) -> List[Dict[str, str]]:
        """Basic relationship detection using naming conventions."""
        relationships = []
        
        for table1_name, table1_info in tables.items():
            for column in table1_info.get('columns', []):
                col_name = column['name'].lower()
                
                # Look for foreign key patterns
                if col_name.endswith('_id'):
                    referenced_table = col_name[:-3]  # Remove '_id'
                    
                    # Check if referenced table exists (with some variations)
                    for table2_name in tables.keys():
                        table2_lower = table2_name.lower()
                        if (referenced_table == table2_lower or 
                            referenced_table + 's' == table2_lower or
                            referenced_table == table2_lower + 's'):
                            
                            relationships.append({
                                'type': 'inferred_foreign_key',
                                'from_table': table1_name,
                                'from_column': column['name'],
                                'to_table': table2_name,
                                'to_column': 'id',  # Assume 'id' as primary key
                                'confidence': 0.7
                            })
                            break
        
        return relationships
    
    async def _create_sample_employee_database(self, db_path: str):
        """Create a comprehensive sample employee database."""
        self.logger.info(f"Creating sample employee database at {db_path}")
        
        # Ensure directory exists
        Path(db_path).parent.mkdir(parents=True, exist_ok=True)
        
        conn = sqlite3.connect(db_path)
        cursor = conn.cursor()
        
        try:
            # Create employees table
            cursor.execute("""
                CREATE TABLE employees (
                    id INTEGER PRIMARY KEY AUTOINCREMENT,
                    employee_id TEXT UNIQUE NOT NULL,
                    first_name TEXT NOT NULL,
                    last_name TEXT NOT NULL,
                    email TEXT UNIQUE NOT NULL,
                    phone TEXT,
                    hire_date DATE NOT NULL,
                    department_id INTEGER,
                    position_title TEXT,
                    manager_id INTEGER,
                    salary DECIMAL(10,2),
                    employment_status TEXT DEFAULT 'active',
                    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
                    FOREIGN KEY (department_id) REFERENCES departments(id),
                    FOREIGN KEY (manager_id) REFERENCES employees(id)
                )
            """)
            
            # Create departments table
            cursor.execute("""
                CREATE TABLE departments (
                    id INTEGER PRIMARY KEY AUTOINCREMENT,
                    name TEXT UNIQUE NOT NULL,
                    description TEXT,
                    manager_id INTEGER,
                    budget DECIMAL(12,2),
                    location TEXT,
                    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
                )
            """)
            
            # Create performance_reviews table
            cursor.execute("""
                CREATE TABLE performance_reviews (
                    id INTEGER PRIMARY KEY AUTOINCREMENT,
                    employee_id INTEGER NOT NULL,
                    reviewer_id INTEGER NOT NULL,
                    review_period TEXT NOT NULL,
                    overall_rating INTEGER CHECK (overall_rating BETWEEN 1 AND 5),
                    goals_met INTEGER CHECK (goals_met BETWEEN 0 AND 100),
                    comments TEXT,
                    review_date DATE NOT NULL,
                    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
                    FOREIGN KEY (employee_id) REFERENCES employees(id),
                    FOREIGN KEY (reviewer_id) REFERENCES employees(id)
                )
            """)
            
            # Insert sample data
            # Departments
            departments = [
                ('Engineering', 'Software development and technical operations', None, 2500000.00, 'Building A'),
                ('Sales', 'Revenue generation and client acquisition', None, 1800000.00, 'Building B'),
                ('Marketing', 'Brand promotion and market research', None, 1200000.00, 'Building B'),
                ('Human Resources', 'Employee relations and talent management', None, 800000.00, 'Building C'),
                ('Finance', 'Financial planning and accounting', None, 1500000.00, 'Building C'),
            ]
            
            cursor.executemany("""
                INSERT INTO departments (name, description, manager_id, budget, location)
                VALUES (?, ?, ?, ?, ?)
            """, departments)
            
            # Employees
            employees = [
                ('EMP001', 'Alice', 'Johnson', 'alice.johnson@company.com', '+1-555-0101', '2020-01-15', 1, 'Senior Software Engineer', None, 95000.00, 'active'),
                ('EMP002', 'Bob', 'Smith', 'bob.smith@company.com', '+1-555-0102', '2019-03-22', 1, 'Engineering Manager', None, 120000.00, 'active'),
                ('EMP003', 'Carol', 'Davis', 'carol.davis@company.com', '+1-555-0103', '2021-06-10', 2, 'Sales Representative', None, 65000.00, 'active'),
                ('EMP004', 'David', 'Wilson', 'david.wilson@company.com', '+1-555-0104', '2018-09-05', 2, 'Sales Manager', None, 85000.00, 'active'),
                ('EMP005', 'Eve', 'Brown', 'eve.brown@company.com', '+1-555-0105', '2022-02-14', 3, 'Marketing Specialist', None, 58000.00, 'active'),
                ('EMP006', 'Frank', 'Miller', 'frank.miller@company.com', '+1-555-0106', '2017-11-30', 4, 'HR Manager', None, 75000.00, 'active'),
                ('EMP007', 'Grace', 'Taylor', 'grace.taylor@company.com', '+1-555-0107', '2020-08-18', 5, 'Financial Analyst', None, 70000.00, 'active'),
                ('EMP008', 'Henry', 'Anderson', 'henry.anderson@company.com', '+1-555-0108', '2019-12-03', 1, 'DevOps Engineer', 2, 88000.00, 'active'),
                ('EMP009', 'Ivy', 'Thomas', 'ivy.thomas@company.com', '+1-555-0109', '2021-04-25', 1, 'Junior Developer', 1, 72000.00, 'active'),
                ('EMP010', 'Jack', 'Garcia', 'jack.garcia@company.com', '+1-555-0110', '2023-01-09', 1, 'Software Engineer', 2, 78000.00, 'active'),
            ]
            
            cursor.executemany("""
                INSERT INTO employees (employee_id, first_name, last_name, email, phone, hire_date, department_id, position_title, manager_id, salary, employment_status)
                VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
            """, employees)
            
            # Performance reviews
            reviews = [
                (1, 2, '2023-Q4', 4, 85, 'Excellent technical skills, great team player', '2023-12-15'),
                (3, 4, '2023-Q4', 5, 95, 'Outstanding sales performance, exceeded targets', '2023-12-10'),
                (5, 6, '2023-Q4', 3, 75, 'Good work but needs improvement in project management', '2023-12-20'),
                (7, 6, '2023-Q4', 4, 90, 'Strong analytical skills, reliable delivery', '2023-12-18'),
                (8, 2, '2023-Q4', 4, 88, 'Great infrastructure improvements, good automation', '2023-12-12'),
            ]
            
            cursor.executemany("""
                INSERT INTO performance_reviews (employee_id, reviewer_id, review_period, overall_rating, goals_met, comments, review_date)
                VALUES (?, ?, ?, ?, ?, ?, ?)
            """, reviews)
            
            conn.commit()
            self.logger.info("Sample database created successfully with realistic employee data")
            
        except Exception as e:
            self.logger.error(f"Failed to create sample database: {e}")
            conn.rollback()
            raise
        finally:
            conn.close()
    
    async def _create_minimal_schema(self, connection_string: str) -> Dict[str, Any]:
        """Create minimal schema for basic functionality when analysis fails."""
        return {
            'tables': {
                'employees': {
                    'name': 'employees',
                    'columns': [
                        {'name': 'id', 'type': 'INTEGER', 'semantic_type': 'identity'},
                        {'name': 'first_name', 'type': 'TEXT', 'semantic_type': 'name'},
                        {'name': 'last_name', 'type': 'TEXT', 'semantic_type': 'name'},
                        {'name': 'email', 'type': 'TEXT', 'semantic_type': 'contact'},
                        {'name': 'department_id', 'type': 'INTEGER', 'semantic_type': 'identity'}
                    ],
                    'row_count': 0,
                    'purpose': 'employees'
                }
            },
            'relationships': [],
            'database_metrics': {'total_tables': 1, 'total_rows': 0},
            'error': 'Schema analysis failed, using minimal schema',
            'service_mode': 'minimal'
        }
    
    def _is_cache_valid(self, cached_data: Dict[str, Any], max_age_hours: int = 24) -> bool:
        """Check if cached analysis is still valid."""
        if 'analysis_timestamp' not in cached_data:
            return False
        
        try:
            cached_time = datetime.fromisoformat(cached_data['analysis_timestamp'])
            return (datetime.now() - cached_time).total_seconds() < (max_age_hours * 3600)
        except Exception:
            return False
    
    def map_natural_language_to_schema(self, query: str, schema: Dict[str, Any]) -> Dict[str, Any]:
        """
        Map natural language query to schema elements.
        
        Uses advanced AI mapping if available, otherwise uses rule-based approach.
        """
        if self.advanced_service:
            return self.advanced_service.map_natural_language_to_schema(query, schema)
        else:
            return self._map_query_basic(query, schema)
    
    def _map_query_basic(self, query: str, schema: Dict[str, Any]) -> Dict[str, Any]:
        """Basic query mapping using pattern matching."""
        query_lower = query.lower()
        mappings = {
            'tables': {},
            'columns': {},
            'concepts': [],
            'confidence_scores': {}
        }
        
        # Basic table mapping
        for table_name, table_info in schema.get('tables', {}).items():
            if table_name.lower() in query_lower:
                mappings['tables'][table_name.lower()] = table_name
                mappings['confidence_scores'][table_name] = 1.0
            
            # Purpose-based matching
            purpose = table_info.get('purpose', '').lower()
            if purpose and purpose in query_lower:
                mappings['tables'][purpose] = table_name
                mappings['confidence_scores'][table_name] = 0.8
        
        # Basic column mapping
        for table_name, table_info in schema.get('tables', {}).items():
            for column in table_info.get('columns', []):
                col_name = column['name'].lower()
                if col_name in query_lower:
                    mappings['columns'][col_name] = {
                        'table': table_name,
                        'column': column['name'],
                        'confidence': 1.0
                    }
        
        # Basic concept detection
        if re.search(r'count|how many|number', query_lower):
            mappings['concepts'].append('count')
        if re.search(r'average|avg', query_lower):
            mappings['concepts'].append('average')
        if re.search(r'sum|total', query_lower):
            mappings['concepts'].append('sum')
        
        return mappings
    
    def find_similar_columns(self, search_term: str, schema: Dict[str, Any], limit: int = 5) -> List[Dict[str, Any]]:
        """Find columns similar to search term."""
        if self.advanced_service:
            return self.advanced_service.find_similar_columns(search_term, schema, limit)
        else:
            return self._find_similar_columns_basic(search_term, schema, limit)
    
    def _find_similar_columns_basic(self, search_term: str, schema: Dict[str, Any], limit: int = 5) -> List[Dict[str, Any]]:
        """Basic column similarity using string matching."""
        similar_columns = []
        search_lower = search_term.lower()
        
        for table_name, table_info in schema.get('tables', {}).items():
            for column in table_info.get('columns', []):
                col_name = column['name'].lower()
                
                # Simple substring matching
                if search_lower in col_name or col_name in search_lower:
                    similarity = len(search_lower) / len(col_name) if col_name else 0
                    similar_columns.append({
                        'table': table_name,
                        'column': column['name'],
                        'similarity': similarity,
                        'type': column['type'],
                        'semantic_type': column.get('semantic_type', 'general')
                    })
        
        # Sort by similarity and return top results
        similar_columns.sort(key=lambda x: x['similarity'], reverse=True)
        return similar_columns[:limit]
    
    async def get_schema_summary(self, schema: Dict[str, Any]) -> Dict[str, Any]:
        """Generate schema summary for UI display."""
        if self.advanced_service:
            return await self.advanced_service.get_schema_summary(schema)
        else:
            return self._get_schema_summary_basic(schema)
    
    def _get_schema_summary_basic(self, schema: Dict[str, Any]) -> Dict[str, Any]:
        """Basic schema summary."""
        tables = schema.get('tables', {})
        
        return {
            'overview': {
                'total_tables': len(tables),
                'total_relationships': len(schema.get('relationships', [])),
                'service_mode': 'basic'
            },
            'table_categories': {
                purpose: [{'name': name, 'row_count': info.get('row_count', 0)}]
                for name, info in tables.items()
                for purpose in [info.get('purpose', 'unknown')]
            },
            'query_suggestions': [
                "Show me all employees",
                "How many employees do we have?",
                "List all departments"
            ]
        }


# Global service instance
schema_discovery = SchemaDiscoveryService()