#include "treeutil.h"
int main(){ string line; getline(cin,line); stringstream ss(line); vector<string> t; string x; while(ss>>x) t.push_back(x);
  int k; cin>>k; TreeNode* root=build(t);
  stack<TreeNode*> st; TreeNode* cur=root;
  while(cur||!st.empty()){ while(cur){ st.push(cur); cur=cur->left; }
    cur=st.top(); st.pop(); if(--k==0){ cout<<cur->val<<endl; return 0; } cur=cur->right; } }
