// Unified student data processing utilities
// This ensures consistent year/section extraction across all components

export interface ProcessedStudent {
  id: string;
  roll_number: string;
  name: string;
  email: string | null;
  department: string | null;
  year: number;
  section: string;
  status: 'Active' | 'Inactive';
  semester: number | null;
}

/**
 * Unified function to extract year and section from roll number
 * This ensures consistency across all components
 */
export const extractYearAndSection = (rollNumber: string): { year: number; section: string } => {
  if (!rollNumber) {
    return { year: 1, section: 'A' };
  }

  const roll = rollNumber.toUpperCase().trim();
  const currentYear = new Date().getFullYear();
  
  let year = 1;
  let section = 'A';
  
  // Universal extraction - works with any roll number format
  const yearMatches = roll.match(/\d{4}/); // Find any 4-digit number
  const letterMatches = roll.match(/[A-Z]/g); // Find all letters
  
  if (yearMatches) {
    const yearDigits = parseInt(yearMatches[0]);
    // Convert to current study year (1-4)
    const studyYear = currentYear - yearDigits + 1;
    year = Math.max(1, Math.min(4, studyYear));
  }
  
  if (letterMatches && letterMatches.length > 0) {
    // Use the last letter as section (most common pattern)
    section = letterMatches[letterMatches.length - 1];
  }
  
  return { year, section };
};

/**
 * Process raw student data from database
 * Ensures consistent transformation across all components
 */
export const processStudentData = (rawStudents: any[]): ProcessedStudent[] => {
  return rawStudents.map(student => {
    const { year, section } = extractYearAndSection(student.roll_number);
    
    return {
      id: student.id,
      roll_number: student.roll_number,
      name: student.name,
      email: student.email || null,
      department: student.departments?.name || student.department || 'Unknown',
      year: year,
      section: section,
      status: (student as any).status || 'Active',
      semester: student.semester || null
    };
  });
};

/**
 * Get unique years from processed students
 */
export const getUniqueYears = (students: ProcessedStudent[]): number[] => {
  return Array.from(new Set(students.map(s => s.year))).sort((a, b) => a - b);
};

/**
 * Get unique departments for a specific year
 */
export const getDepartmentsForYear = (students: ProcessedStudent[], year: number): string[] => {
  return Array.from(new Set(
    students
      .filter(s => s.year === year)
      .map(s => s.department)
      .filter(Boolean)
  ));
};

/**
 * Get unique sections for a specific year and department
 */
export const getSectionsForYearDepartment = (
  students: ProcessedStudent[], 
  year: number, 
  department: string
): string[] => {
  return Array.from(new Set(
    students
      .filter(s => s.year === year && s.department === department)
      .map(s => s.section)
  ));
};

/**
 * Filter students by year, department, and section
 */
export const filterStudents = (
  students: ProcessedStudent[],
  year: string,
  department: string,
  section: string
): ProcessedStudent[] => {
  return students.filter(student => {
    const yearMatch = !year || student.year.toString() === year;
    const deptMatch = !department || student.department === department;
    const sectionMatch = !section || student.section === section;
    return yearMatch && deptMatch && sectionMatch;
  });
};
