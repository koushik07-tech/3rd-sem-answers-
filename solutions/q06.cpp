#include "treeutil.h"
class solution{ public:
  int maxDepth(TreeNode* root){ if(!root) return 0;
    return 1+max(maxDepth(root->left),maxDepth(root->right)); } };
int main(){ int n; cin>>n; vector<string> t(n); for(auto&s:t)cin>>s;
  cout<<solution().maxDepth(build(t))<<endl; }
