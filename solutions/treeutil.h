#include <bits/stdc++.h>
using namespace std;
struct TreeNode { int val; TreeNode *left, *right; TreeNode(int v):val(v),left(nullptr),right(nullptr){} };
TreeNode* build(const vector<string>& t){
  if(t.empty()||t[0]=="null") return nullptr;
  TreeNode* root=new TreeNode(stoi(t[0])); queue<TreeNode*> q; q.push(root); size_t i=1;
  while(!q.empty() && i<t.size()){
    TreeNode* cur=q.front(); q.pop();
    if(i<t.size()){ if(t[i]!="null"){cur->left=new TreeNode(stoi(t[i])); q.push(cur->left);} i++; }
    if(i<t.size()){ if(t[i]!="null"){cur->right=new TreeNode(stoi(t[i])); q.push(cur->right);} i++; }
  } return root; }
