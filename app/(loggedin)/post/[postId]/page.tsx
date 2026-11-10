import PostView from "./postView";
import { getDataNoToken } from "../../../../services/unauthenticatedApiCalls";

export async function generateMetadata({ params }: { params: Promise<{ postId: string }> }) {
  const { postId } = await params;
  const post = await getDataNoToken(`${process.env.NEXT_PUBLIC_API_BASE_URL}/v1/post/${postId}/`);
  return {
    title: `${post.title} - Teacher Lounge`,
    description: post.body.substring(0, 160),
    keywords: 'teaching, education, teacher lounge, post, discussion',
  };
}

export default async function Page({ params }: { params: Promise<{ postId: string }> }) {
  const { postId } = await params;
  return (
    <div>
      <PostView postId={postId} />
    </div>
  );
}