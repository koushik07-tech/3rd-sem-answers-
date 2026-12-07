#include <bits/stdc++.h>
using namespace std;
class Node { public: int data; Node* next;
  Node(int v, Node* a){data=v;next=a;} Node(int v){data=v;next=NULL;} };
class solution { public:
  Node* removeElements(Node* head, int K) {
    Node dummy(0, head); Node* cur=&dummy;
    while(cur->next){
      if(cur->next->data==K){ Node* t=cur->next; cur->next=t->next; delete t; }
      else cur=cur->next; }
    return dummy.next; } };
int main(){ int n; cin>>n; vector<int> v; string tok;
  while((int)v.size()<n && cin>>tok){ if(tok=="->") continue;   // tolerate arrows
    if(tok.size()>2 && tok.substr(tok.size()-2)=="->") tok.pop_back(), tok.pop_back();
    v.push_back(stoi(tok)); }
  int K; cin>>K;
  Node* head=NULL; Node* tail=NULL;
  for(int x:v){ Node* nd=new Node(x); if(!head) head=tail=nd; else tail=tail->next=nd; }
  head=solution().removeElements(head,K);
  for(Node* p=head;p;p=p->next) cout<<p->data<<(p->next?" ":"");
  cout<<endl; }
