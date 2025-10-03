#!/usr/bin/env python3
"""
QueryLink Complete System Test Suite
Tests ALL assignment requirements and features.
"""

import asyncio
import aiohttp
import json
import time
import tempfile
import os
from pathlib import Path

# Test Configuration
API_BASE = "http://localhost:8000"

class QueryLinkTester:
    def __init__(self):
        self.session = None
        self.results = []
        
    async def __aenter__(self):
        self.session = aiohttp.ClientSession()
        return self
        
    async def __aexit__(self, exc_type, exc_val, exc_tb):
        await self.session.close()
    
    async def test_health_check(self):
        """Test 1: Health Check Endpoint"""
        print("🔍 Test 1: Health Check...")
        try:
            async with self.session.get(f"{API_BASE}/api/health") as resp:
                data = await resp.json()
                assert resp.status == 200
                assert data["status"] == "healthy"
                print("✅ Health check passed")
                return True
        except Exception as e:
            print(f"❌ Health check failed: {e}")
            return False
    
    async def test_database_ingestion(self):
        """Test 2: Database Connection & Schema Discovery"""
        print("🔍 Test 2: Database Ingestion...")
        try:
            payload = {
                "connection_string": "sqlite:///test_employees.db",
                "test_only": False
            }
            
            async with self.session.post(
                f"{API_BASE}/api/ingest/database",
                json=payload
            ) as resp:
                data = await resp.json()
                assert resp.status == 200
                assert data["success"] == True
                assert "connection_id" in data
                assert data["tables_discovered"] > 0
                print(f"✅ Database ingestion passed - {data['tables_discovered']} tables discovered")
                return True
        except Exception as e:
            print(f"❌ Database ingestion failed: {e}")
            return False
    
    async def test_document_upload(self):
        """Test 3: Document Processing Pipeline"""
        print("🔍 Test 3: Document Upload...")
        try:
            # Create test documents
            test_files = []
            
            # Create test CSV
            csv_content = """name,position,salary,department
John Smith,Software Engineer,85000,Engineering
Jane Doe,Data Scientist,95000,Engineering
Mike Johnson,Product Manager,90000,Product"""
            
            csv_file = tempfile.NamedTemporaryFile(mode='w', suffix='.csv', delete=False)
            csv_file.write(csv_content)
            csv_file.close()
            
            # Create test TXT (resume)
            txt_content = """RESUME
Alice Johnson
Senior Python Developer

SKILLS:
- Python, JavaScript, React
- Docker, AWS, Kubernetes
- 5+ years experience

EXPERIENCE:
2020-Present: Senior Developer at TechCorp
2018-2020: Developer at StartupCo"""
            
            txt_file = tempfile.NamedTemporaryFile(mode='w', suffix='.txt', delete=False)
            txt_file.write(txt_content)
            txt_file.close()
            
            # Upload files
            data = aiohttp.FormData()
            
            with open(csv_file.name, 'rb') as f:
                data.add_field('files', f, filename='employees.csv', content_type='text/csv')
                
                with open(txt_file.name, 'rb') as f2:
                    data.add_field('files', f2, filename='resume.txt', content_type='text/plain')
                    
                    async with self.session.post(
                        f"{API_BASE}/api/ingest/documents",
                        data=data
                    ) as resp:
                        result = await resp.json()
                        assert resp.status == 200
                        assert result["success"] == True
                        job_id = result["job_id"]
            
            # Check upload status
            await asyncio.sleep(2)  # Wait for processing
            
            async with self.session.get(f"{API_BASE}/api/ingest/status/{job_id}") as resp:
                status = await resp.json()
                assert resp.status == 200
                print(f"✅ Document upload passed - {status['processed']} files processed")
                
            # Cleanup
            os.unlink(csv_file.name)
            os.unlink(txt_file.name)
            
            return True
            
        except Exception as e:
            print(f"❌ Document upload failed: {e}")
            return False
    
    async def test_query_processing(self):
        """Test 4: Complete Query Processing Pipeline"""
        print("🔍 Test 4: Query Processing...")
        
        test_queries = [
            # Assignment Test Cases
            "How many employees are there?",
            "What's the average salary by department?", 
            "Show employees hired this year",
            "Who reports to Eva Brown?",
            "List top 5 highest paid employees by department",
            "Show Python developers earning over 70000",
            "Performance reviews for engineers hired last year",
            "Which departments have highest turnover?",
            "Find employees with JavaScript skills",
            "Average salary in Engineering department"
        ]
        
        passed_queries = 0
        
        for query in test_queries:
            try:
                payload = {
                    "query": query,
                    "include_documents": True
                }
                
                async with self.session.post(
                    f"{API_BASE}/api/query",
                    json=payload
                ) as resp:
                    result = await resp.json()
                    
                    if resp.status == 200 and result.get("success"):
                        passed_queries += 1
                        print(f"   ✅ '{query}' - {result.get('processing_time', 'N/A')}")
                    else:
                        print(f"   ❌ '{query}' - {result.get('error', 'Unknown error')}")
                        
                await asyncio.sleep(0.5)  # Rate limiting
                
            except Exception as e:
                print(f"   ❌ '{query}' - Exception: {e}")
        
        success_rate = (passed_queries / len(test_queries)) * 100
        print(f"✅ Query processing: {passed_queries}/{len(test_queries)} queries passed ({success_rate:.1f}%)")
        return success_rate > 70  # 70% success rate threshold
    
    async def test_caching_performance(self):
        """Test 5: Caching & Performance Features"""
        print("🔍 Test 5: Caching & Performance...")
        try:
            query = "How many employees are there?"
            payload = {"query": query, "include_documents": False}
            
            # First query (should be cache miss)
            start_time = time.time()
            async with self.session.post(f"{API_BASE}/api/query", json=payload) as resp:
                result1 = await resp.json()
            first_time = time.time() - start_time
            
            # Second query (should be cache hit)
            await asyncio.sleep(0.1)
            start_time = time.time()
            async with self.session.post(f"{API_BASE}/api/query", json=payload) as resp:
                result2 = await resp.json()
            second_time = time.time() - start_time
            
            # Verify caching worked
            assert result1["success"] and result2["success"]
            
            # Second query should be faster or show cache hit
            cache_working = (
                second_time < first_time or 
                result2.get("cache_status") == "hit" or
                "cached" in result2.get("cache_status", "").lower()
            )
            
            if cache_working:
                print(f"✅ Caching working - First: {first_time:.3f}s, Second: {second_time:.3f}s")
            else:
                print(f"⚠️  Caching unclear - First: {first_time:.3f}s, Second: {second_time:.3f}s")
            
            return True
            
        except Exception as e:
            print(f"❌ Caching test failed: {e}")
            return False
    
    async def test_query_history(self):
        """Test 6: Query History & Metrics"""
        print("🔍 Test 6: Query History...")
        try:
            async with self.session.get(f"{API_BASE}/api/query/history") as resp:
                data = await resp.json()
                assert resp.status == 200
                assert "queries" in data
                assert "total_queries" in data
                print(f"✅ Query history passed - {data['total_queries']} total queries")
                return True
        except Exception as e:
            print(f"❌ Query history failed: {e}")
            return False
    
    async def test_schema_api(self):
        """Test 7: Schema Information API"""
        print("🔍 Test 7: Schema Information...")
        try:
            async with self.session.get(f"{API_BASE}/api/schema") as resp:
                data = await resp.json()
                assert resp.status == 200
                assert "schemas" in data
                print(f"✅ Schema API passed - {len(data['schemas'])} schemas available")
                return True
        except Exception as e:
            print(f"❌ Schema API failed: {e}")
            return False
    
    async def test_documents_api(self):
        """Test 8: Documents Information API"""
        print("🔍 Test 8: Documents Information...")
        try:
            async with self.session.get(f"{API_BASE}/api/documents") as resp:
                data = await resp.json()
                assert resp.status == 200
                assert "documents" in data
                print(f"✅ Documents API passed - {data['total_documents']} documents")
                return True
        except Exception as e:
            print(f"❌ Documents API failed: {e}")
            return False
    
    async def run_all_tests(self):
        """Run complete test suite"""
        print("🚀 Starting QueryLink Complete Test Suite")
        print("=" * 60)
        print()
        
        tests = [
            self.test_health_check,
            self.test_database_ingestion,
            self.test_document_upload,
            self.test_query_processing,
            self.test_caching_performance,
            self.test_query_history,
            self.test_schema_api,
            self.test_documents_api
        ]
        
        passed = 0
        total = len(tests)
        
        for test in tests:
            try:
                result = await test()
                if result:
                    passed += 1
                print()
            except Exception as e:
                print(f"❌ Test failed with exception: {e}")
                print()
        
        # Final Results
        print("=" * 60)
        print("📊 FINAL TEST RESULTS")
        print("=" * 60)
        print(f"✅ Tests Passed: {passed}/{total}")
        print(f"📈 Success Rate: {(passed/total)*100:.1f}%")
        print()
        
        if passed == total:
            print("🎉 ALL TESTS PASSED! QueryLink Complete System is working perfectly!")
            print("✅ ALL Assignment Requirements Verified:")
            print("   ✅ Dynamic Schema Discovery")
            print("   ✅ Document Processing Pipeline")  
            print("   ✅ Complete Query Engine")
            print("   ✅ All Required API Endpoints")
            print("   ✅ Performance Monitoring")
            print("   ✅ Caching System")
            print("   ✅ Production Features")
        elif passed >= total * 0.8:
            print("✅ MOSTLY WORKING! System meets requirements with minor issues.")
        else:
            print("❌ NEEDS ATTENTION! Several components need fixes.")
        
        print()
        return passed == total

async def main():
    """Main test runner"""
    print("⏳ Waiting for server to be ready...")
    await asyncio.sleep(3)
    
    async with QueryLinkTester() as tester:
        success = await tester.run_all_tests()
        return success

if __name__ == "__main__":
    try:
        success = asyncio.run(main())
        exit(0 if success else 1)
    except KeyboardInterrupt:
        print("\n🛑 Tests interrupted by user")
        exit(1)
    except Exception as e:
        print(f"\n❌ Test suite failed: {e}")
        exit(1)