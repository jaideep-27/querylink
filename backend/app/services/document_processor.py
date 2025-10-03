"""
Document processing service for handling PDF, DOCX, CSV and other file types.
"""

import os
import logging
import hashlib
from typing import List, Dict, Any, Optional
import aiofiles
import pandas as pd
from datetime import datetime
from pathlib import Path
import asyncio

# Document processing imports (will be installed)
try:
    from PyPDF2 import PdfReader
    from docx import Document as DocxDocument
    from sentence_transformers import SentenceTransformer
    import numpy as np
except ImportError:
    logger = logging.getLogger(__name__)
    logger.warning("Document processing libraries not available. Install with: pip install PyPDF2 python-docx sentence-transformers")

from app.core.config import settings
from app.core.cache import cache_manager

logger = logging.getLogger(__name__)


class DocumentProcessor:
    """Process and analyze various document types for employee data."""
    
    def __init__(self):
        self.upload_dir = Path(settings.UPLOAD_DIR)
        self.upload_dir.mkdir(exist_ok=True)
        
        # Initialize embedding model
        try:
            self.embedding_model = SentenceTransformer(settings.EMBEDDING_MODEL)
        except Exception as e:
            logger.warning(f"Could not load embedding model: {e}")
            self.embedding_model = None
        
        self.processed_documents = {}
        self.document_embeddings = {}
    
    async def process_documents(self, file_paths: List[str]) -> Dict[str, Any]:
        """
        Process multiple documents and generate embeddings.
        
        Args:
            file_paths: List of file paths to process
            
        Returns:
            Processing results with document metadata and embeddings
        """
        results = {
            'processed_files': [],
            'failed_files': [],
            'total_chunks': 0,
            'processing_time': 0
        }
        
        start_time = datetime.now()
        
        # Process files concurrently (with limit)
        semaphore = asyncio.Semaphore(3)  # Max 3 concurrent file processes
        tasks = []
        
        for file_path in file_paths:
            task = self._process_single_file(semaphore, file_path)
            tasks.append(task)
        
        # Wait for all files to be processed
        file_results = await asyncio.gather(*tasks, return_exceptions=True)
        
        # Compile results
        for i, result in enumerate(file_results):
            file_path = file_paths[i]
            
            if isinstance(result, Exception):
                logger.error(f"Failed to process {file_path}: {result}")
                results['failed_files'].append({
                    'file': file_path,
                    'error': str(result)
                })
            else:
                results['processed_files'].append(result)
                results['total_chunks'] += result.get('chunk_count', 0)
        
        end_time = datetime.now()
        results['processing_time'] = (end_time - start_time).total_seconds()
        
        logger.info(f"Processed {len(results['processed_files'])} files in {results['processing_time']:.2f}s")
        
        return results
    
    async def _process_single_file(self, semaphore: asyncio.Semaphore, file_path: str) -> Dict[str, Any]:
        """Process a single file with concurrency control."""
        async with semaphore:
            return await self._extract_and_chunk_document(file_path)
    
    async def _extract_and_chunk_document(self, file_path: str) -> Dict[str, Any]:
        """Extract text from document and create intelligent chunks."""
        file_ext = Path(file_path).suffix.lower()
        
        # Extract text based on file type
        if file_ext == '.pdf':
            content = await self._extract_pdf_text(file_path)
        elif file_ext == '.docx':
            content = await self._extract_docx_text(file_path)
        elif file_ext == '.txt':
            content = await self._extract_txt_text(file_path)
        elif file_ext == '.csv':
            content = await self._extract_csv_text(file_path)
        else:
            raise ValueError(f"Unsupported file type: {file_ext}")
        
        # Create document metadata
        file_stat = os.stat(file_path)
        doc_metadata = {
            'file_path': file_path,
            'file_name': Path(file_path).name,
            'file_type': file_ext,
            'file_size': file_stat.st_size,
            'processed_at': datetime.now().isoformat(),
            'content_length': len(content)
        }
        
        # Intelligent chunking
        chunks = self.dynamic_chunking(content, file_ext)
        
        # Generate embeddings for chunks
        embeddings = []
        if self.embedding_model and chunks:
            try:
                chunk_texts = [chunk['text'] for chunk in chunks]
                embeddings = self.embedding_model.encode(chunk_texts).tolist()
                
                # Add embeddings to chunks
                for i, chunk in enumerate(chunks):
                    chunk['embedding'] = embeddings[i]
                    
            except Exception as e:
                logger.error(f"Embedding generation failed for {file_path}: {e}")
        
        # Store document
        doc_id = self._generate_document_id(file_path)
        document_data = {
            'metadata': doc_metadata,
            'chunks': chunks,
            'embeddings': embeddings
        }
        
        self.processed_documents[doc_id] = document_data
        
        return {
            'document_id': doc_id,
            'file_name': doc_metadata['file_name'],
            'file_type': file_ext,
            'chunk_count': len(chunks),
            'has_embeddings': len(embeddings) > 0,
            'content_preview': content[:200] + "..." if len(content) > 200 else content
        }
    
    async def _extract_pdf_text(self, file_path: str) -> str:
        """Extract text from PDF file."""
        try:
            with open(file_path, 'rb') as file:
                reader = PdfReader(file)
                text = ""
                for page in reader.pages:
                    text += page.extract_text() + "\n"
                return text.strip()
        except Exception as e:
            logger.error(f"PDF extraction failed for {file_path}: {e}")
            raise
    
    async def _extract_docx_text(self, file_path: str) -> str:
        """Extract text from DOCX file."""
        try:
            doc = DocxDocument(file_path)
            paragraphs = [p.text for p in doc.paragraphs if p.text.strip()]
            return "\n".join(paragraphs)
        except Exception as e:
            logger.error(f"DOCX extraction failed for {file_path}: {e}")
            raise
    
    async def _extract_txt_text(self, file_path: str) -> str:
        """Extract text from TXT file."""
        try:
            async with aiofiles.open(file_path, 'r', encoding='utf-8') as file:
                return await file.read()
        except Exception as e:
            logger.error(f"TXT extraction failed for {file_path}: {e}")
            raise
    
    async def _extract_csv_text(self, file_path: str) -> str:
        """Extract and format CSV data as text."""
        try:
            df = pd.read_csv(file_path)
            
            # Create a text representation of the CSV
            text_parts = []
            text_parts.append(f"CSV File with {len(df)} rows and {len(df.columns)} columns")
            text_parts.append(f"Columns: {', '.join(df.columns.tolist())}")
            
            # Add sample rows as text
            for idx, row in df.head(10).iterrows():
                row_text = []
                for col, value in row.items():
                    if pd.notna(value):
                        row_text.append(f"{col}: {value}")
                text_parts.append(" | ".join(row_text))
            
            return "\n".join(text_parts)
        except Exception as e:
            logger.error(f"CSV extraction failed for {file_path}: {e}")
            raise
    
    def dynamic_chunking(self, content: str, doc_type: str) -> List[Dict[str, Any]]:
        """
        Intelligent chunking based on document structure.
        
        Args:
            content: Document text content
            doc_type: File type (.pdf, .docx, etc.)
            
        Returns:
            List of text chunks with metadata
        """
        chunks = []
        
        if doc_type == '.csv':
            # CSV files: each major section as a chunk
            lines = content.split('\n')
            current_chunk = []
            
            for line in lines:
                current_chunk.append(line)
                if len('\n'.join(current_chunk)) > settings.CHUNK_SIZE:
                    chunks.append({
                        'text': '\n'.join(current_chunk),
                        'type': 'csv_section',
                        'chunk_index': len(chunks)
                    })
                    current_chunk = []
            
            if current_chunk:
                chunks.append({
                    'text': '\n'.join(current_chunk),
                    'type': 'csv_section',
                    'chunk_index': len(chunks)
                })
        
        else:
            # Text documents: paragraph-aware chunking
            paragraphs = [p.strip() for p in content.split('\n\n') if p.strip()]
            
            current_chunk = []
            current_size = 0
            
            for paragraph in paragraphs:
                para_size = len(paragraph)
                
                if current_size + para_size > settings.CHUNK_SIZE and current_chunk:
                    # Save current chunk
                    chunk_text = '\n\n'.join(current_chunk)
                    chunks.append({
                        'text': chunk_text,
                        'type': self._detect_chunk_type(chunk_text),
                        'chunk_index': len(chunks),
                        'word_count': len(chunk_text.split())
                    })
                    
                    current_chunk = []
                    current_size = 0
                
                current_chunk.append(paragraph)
                current_size += para_size
            
            # Add final chunk
            if current_chunk:
                chunk_text = '\n\n'.join(current_chunk)
                chunks.append({
                    'text': chunk_text,
                    'type': self._detect_chunk_type(chunk_text),
                    'chunk_index': len(chunks),
                    'word_count': len(chunk_text.split())
                })
        
        logger.info(f"Created {len(chunks)} chunks from {doc_type} document")
        return chunks
    
    def _detect_chunk_type(self, text: str) -> str:
        """Detect the type of content in a chunk."""
        text_lower = text.lower()
        
        # Resume sections
        if any(keyword in text_lower for keyword in ['experience', 'work history', 'employment']):
            return 'experience'
        elif any(keyword in text_lower for keyword in ['skills', 'technical skills', 'competencies']):
            return 'skills'
        elif any(keyword in text_lower for keyword in ['education', 'degree', 'university', 'college']):
            return 'education'
        elif any(keyword in text_lower for keyword in ['contact', 'email', 'phone', 'address']):
            return 'contact'
        
        # Contract/legal documents
        elif any(keyword in text_lower for keyword in ['clause', 'agreement', 'terms', 'conditions']):
            return 'legal'
        
        # General content
        else:
            return 'general'
    
    def _generate_document_id(self, file_path: str) -> str:
        """Generate unique document ID based on file path and content hash."""
        return hashlib.md5(file_path.encode()).hexdigest()
    
    async def search_documents(self, query: str, top_k: int = 5) -> List[Dict[str, Any]]:
        """
        Search documents using semantic similarity.
        
        Args:
            query: Search query
            top_k: Number of results to return
            
        Returns:
            List of relevant document chunks
        """
        if not self.embedding_model:
            logger.warning("No embedding model available for document search")
            return []
        
        try:
            # Generate query embedding
            query_embedding = self.embedding_model.encode([query])[0]
            
            # Collect all chunks with embeddings
            all_chunks = []
            for doc_id, doc_data in self.processed_documents.items():
                for chunk in doc_data['chunks']:
                    if 'embedding' in chunk:
                        all_chunks.append({
                            'document_id': doc_id,
                            'chunk': chunk,
                            'metadata': doc_data['metadata']
                        })
            
            if not all_chunks:
                return []
            
            # Calculate similarities
            similarities = []
            for item in all_chunks:
                chunk_embedding = np.array(item['chunk']['embedding'])
                similarity = np.dot(query_embedding, chunk_embedding) / (
                    np.linalg.norm(query_embedding) * np.linalg.norm(chunk_embedding)
                )
                similarities.append((similarity, item))
            
            # Sort by similarity and return top results
            similarities.sort(key=lambda x: x[0], reverse=True)
            
            results = []
            for similarity, item in similarities[:top_k]:
                results.append({
                    'similarity_score': float(similarity),
                    'document_name': item['metadata']['file_name'],
                    'document_type': item['metadata']['file_type'],
                    'chunk_text': item['chunk']['text'],
                    'chunk_type': item['chunk']['type'],
                    'document_id': item['document_id']
                })
            
            return results
            
        except Exception as e:
            logger.error(f"Document search failed: {e}")
            return []
    
    async def get_processing_status(self) -> Dict[str, Any]:
        """Get current document processing status."""
        total_documents = len(self.processed_documents)
        total_chunks = sum(
            len(doc_data['chunks']) 
            for doc_data in self.processed_documents.values()
        )
        
        return {
            'total_documents': total_documents,
            'total_chunks': total_chunks,
            'documents_with_embeddings': sum(
                1 for doc_data in self.processed_documents.values()
                if doc_data.get('embeddings')
            ),
            'supported_formats': ['.pdf', '.docx', '.txt', '.csv'],
            'embedding_model': settings.EMBEDDING_MODEL if self.embedding_model else None
        }