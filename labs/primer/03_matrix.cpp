#include "check.hpp"
#include <vector>

int index_of(int row, int col, int width) {
    // STUDENT: Which flat position holds (row, col)?
    return col;
}

int dot_cell(const std::vector<int>& a, const std::vector<int>& b,
             int row, int col, int inner, int out_cols) {
    int result = 0;
    for (int k = 0; k < inner; ++k) {
        result += a.at(index_of(row, k, inner)) * b.at(index_of(k, col, out_cols));
    }
    return result;
}

int main() {
    std::vector<int> a = {1, 2, 3, 4, 5, 6};  // two rows of three
    std::vector<int> b = {1, 0, 0, 1, 1, 1};  // three rows of two
    bool x = check("flat index of (1,2)", index_of(1, 2, 3), 5);
    bool y = check("C(0,1)", dot_cell(a, b, 0, 1, 3, 2), 5);
    bool z = check("C(1,0)", dot_cell(a, b, 1, 0, 3, 2), 10);
    return x && y && z ? 0 : 1;
}
