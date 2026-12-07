#include "treeutil.h"
class solution{ public:
  bool mirror(TreeNode*a,TreeNode*b){ if(!a&&!b) return true; if(!a||!b) return false;
    return a->val==b->val && mirror(a->left,b->right) && mirror(a->right,b->left); }
  bool isSymmetric(TreeNode* root){ return !root || mirror(root->left,root->right); } };
int main(){ int n; while(cin>>n){ vector<string> t(n); for(auto&s:t)cin>>s;
  cout<<(solution().isSymmetric(build(t))?"true":"false")<<endl; } }
